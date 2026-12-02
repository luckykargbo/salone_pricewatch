import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { getSupabaseClient } from '@/services/supabase/client';
import { AppStateProvider } from '@/stores/appStore';
import { AuthProvider, RESTORE_TIMEOUT_MS, useAuth } from '@/stores/authStore';
import { getRecoveryPending, setRecoveryPending } from '@/utils/storage';

import { createFakeSupabase, FakeSupabase, SESSION } from './helpers/fakeSupabase';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);
jest.mock('@/services/supabase/client', () => ({ getSupabaseClient: jest.fn() }));

let fake: FakeSupabase;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AppStateProvider>
    <AuthProvider>{children}</AuthProvider>
  </AppStateProvider>
);
const setup = async () => (await renderHook(() => useAuth(), { wrapper })).result;

beforeEach(async () => {
  await AsyncStorage.clear();
  fake = createFakeSupabase();
  (getSupabaseClient as jest.Mock).mockReturnValue(fake);
});

describe('session state', () => {
  it('restores a persisted session', async () => {
    fake.state.initialSession = SESSION;
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.user).toEqual({ id: 'user-1', email: 'citizen@example.com' });
  });

  it('is unauthenticated without a session', async () => {
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
  });

  it('stays initializing, then releases the app if restoring hangs', async () => {
    jest.useFakeTimers();
    try {
      fake.state.restores = false;
      const result = await setup();
      expect(result.current.status).toBe('initializing');
      await act(async () => jest.advanceTimersByTime(RESTORE_TIMEOUT_MS));
      expect(result.current.status).toBe('unauthenticated');
      // A late session is still honoured.
      await act(async () => fake.emit('TOKEN_REFRESHED', SESSION));
      expect(result.current.status).toBe('authenticated');
    } finally {
      jest.useRealTimers();
    }
  });

  it('works in guest mode when Supabase is not configured', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue(null);
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    expect(await result.current.signIn('a@example.com', 'x')).toEqual({
      ok: false,
      error: 'not_configured',
    });
  });

  it('reports an expired session but not a deliberate sign out', async () => {
    fake.state.initialSession = SESSION;
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    await act(async () => fake.emit('SIGNED_OUT', null));
    expect(result.current.notice).toBe('session_expired');

    await act(async () => void (await result.current.signIn('a@example.com', 'x')));
    expect(result.current.notice).toBeNull();
    await act(async () => void (await result.current.signOut()));
    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.notice).toBeNull();
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('registration and verification', () => {
  const input = { fullName: 'A B', email: 'a@example.com', password: 'market2026', phone: null };

  it('waits for verification and sends no role', async () => {
    const result = await setup();
    await act(async () => void (await result.current.register(input)));
    expect(result.current.status).toBe('verification-pending');
    expect(result.current.pendingEmail).toBe('a@example.com');
    expect(JSON.stringify(fake.auth.signUp.mock.calls[0][0])).not.toMatch(/role/i);
  });

  it('becomes authenticated when the link is completed', async () => {
    const result = await setup();
    await act(async () => void (await result.current.register(input)));
    await act(async () => void (await result.current.completeLink('signup-code')));
    expect(result.current.status).toBe('authenticated');
    expect(result.current.pendingEmail).toBeNull();
  });

  it('moves an unverified sign-in to verification', async () => {
    fake.auth.signInWithPassword.mockResolvedValueOnce({ error: { code: 'email_not_confirmed' } });
    const result = await setup();
    await act(async () => void (await result.current.signIn('a@example.com', 'x')));
    expect(result.current.status).toBe('verification-pending');
  });

  it('does not reveal rate limits or unknown addresses when emailing', async () => {
    const result = await setup();
    fake.auth.resend.mockResolvedValueOnce({ error: { code: 'over_email_send_rate_limit' } });
    expect((await result.current.resendVerification('a@example.com')).ok).toBe(true);
    fake.auth.resetPasswordForEmail.mockResolvedValueOnce({ error: { code: 'user_not_found' } });
    expect((await result.current.requestPasswordReset('a@example.com')).ok).toBe(true);
    fake.auth.resetPasswordForEmail.mockResolvedValueOnce({
      error: { name: 'AuthRetryableFetchError' },
    });
    expect(await result.current.requestPasswordReset('a@example.com')).toEqual({
      ok: false,
      error: 'network',
    });
  });
});

describe('password recovery', () => {
  it('stays in recovery until a new password is set, then ends other sessions', async () => {
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => void (await result.current.completeLink('recovery-code')));
    expect(result.current.status).toBe('password-recovery');
    expect(await getRecoveryPending()).toBe(true);

    await act(async () => void (await result.current.updatePassword('newmarket2026')));
    expect(result.current.status).toBe('authenticated');
    expect(await getRecoveryPending()).toBe(false);
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });

  it('remains in recovery after an app restart', async () => {
    await setRecoveryPending(true);
    fake.state.initialSession = SESSION;
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('password-recovery'));
  });

  it('discards a leftover recovery flag when there is no session', async () => {
    await setRecoveryPending(true);
    const result = await setup();
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    await act(async () => void (await result.current.completeLink('signup-code')));
    expect(result.current.status).toBe('authenticated');
  });

  it('keeps recovery state when the new password is rejected', async () => {
    const result = await setup();
    await act(async () => void (await result.current.completeLink('recovery-code')));
    fake.auth.updateUser.mockResolvedValueOnce({ error: { code: 'same_password' } });
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.updatePassword('market2026');
    });
    expect(outcome).toEqual({ ok: false, error: 'same_password' });
    expect(result.current.status).toBe('password-recovery');
  });
});
