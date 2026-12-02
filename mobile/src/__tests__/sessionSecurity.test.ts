import * as SecureStore from 'expo-secure-store';

import { isPrivilegedSupabaseKey, resolveSupabaseConfig } from '@/config/env';
import { CHUNK_SIZE, secureSessionStorage } from '@/services/supabase/secureSessionStorage';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
    __store: store,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

const store = (SecureStore as unknown as { __store: Map<string, string> }).__store;

describe('secure session persistence', () => {
  beforeEach(() => {
    store.clear();
    jest.clearAllMocks();
  });

  it('restores a saved session, including long and non-ASCII values', async () => {
    const session = JSON.stringify({ name: 'Fɔday Séssé', token: 'x'.repeat(6000) });
    await secureSessionStorage.setItem('session', session);
    expect(await secureSessionStorage.getItem('session')).toBe(session);
    for (const value of store.values()) expect(value.length).toBeLessThanOrEqual(CHUNK_SIZE);
  });

  it('returns null when nothing is stored', async () => {
    expect(await secureSessionStorage.getItem('session')).toBeNull();
  });

  it('replaces a session without leaving old chunks behind', async () => {
    await secureSessionStorage.setItem('session', 'a'.repeat(5000));
    await secureSessionStorage.setItem('session', 'short');
    expect(await secureSessionStorage.getItem('session')).toBe('short');
    expect(store.size).toBe(2);
  });

  it('keeps the previous session when a write is interrupted', async () => {
    await secureSessionStorage.setItem('session', 'old');
    (SecureStore.setItemAsync as jest.Mock).mockRejectedValueOnce(new Error('keystore'));
    await expect(secureSessionStorage.setItem('session', 'new')).rejects.toThrow('keystore');
    expect(await secureSessionStorage.getItem('session')).toBe('old');
  });

  it('removes everything on sign out', async () => {
    await secureSessionStorage.setItem('session', 'a'.repeat(5000));
    await secureSessionStorage.removeItem('session');
    expect(store.size).toBe(0);
  });

  it('treats an unreadable keystore as signed out', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error('corrupt'));
    expect(await secureSessionStorage.getItem('session')).toBeNull();
  });

  it('uses only characters SecureStore accepts in keys', async () => {
    await secureSessionStorage.setItem('sb:auth/token', 'v');
    for (const key of store.keys()) expect(key).toMatch(/^[\w.-]+$/);
  });
});

describe('Supabase configuration', () => {
  const jwt = (role: string) => `h.${btoa(JSON.stringify({ role })).replace(/=+$/, '')}.s`;

  it('is absent until both values are supplied', () => {
    expect(resolveSupabaseConfig(undefined, undefined)).toBeNull();
    expect(resolveSupabaseConfig('https://x.supabase.co', ' ')).toBeNull();
  });

  it('accepts public keys over HTTPS', () => {
    expect(resolveSupabaseConfig('https://x.supabase.co', 'sb_publishable_x')).not.toBeNull();
    expect(resolveSupabaseConfig('https://x.supabase.co', jwt('anon'))).not.toBeNull();
  });

  it('refuses privileged keys and insecure URLs', () => {
    expect(isPrivilegedSupabaseKey('sb_secret_x')).toBe(true);
    expect(isPrivilegedSupabaseKey(jwt('service_role'))).toBe(true);
    expect(resolveSupabaseConfig('https://x.supabase.co', jwt('service_role'))).toBeNull();
    expect(resolveSupabaseConfig('http://x.supabase.co', 'sb_publishable_x')).toBeNull();
    expect(resolveSupabaseConfig('http://localhost.evil.com', 'sb_publishable_x')).toBeNull();
  });
});
