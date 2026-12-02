import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { deriveAuthStatus } from '@/features/auth/authStatus';
import { AppErrorCode, Result } from '@/services/auth/authErrors';
import * as authService from '@/services/auth/authService';
import { getSupabaseClient } from '@/services/supabase/client';
import { AuthStatus } from '@/types';
import { getRecoveryPending, setRecoveryPending } from '@/utils/storage';

import { useAppState } from './appStore';

/** Restoring a session must never hold up public browsing, e.g. on a slow network. */
export const RESTORE_TIMEOUT_MS = 5000;

/** Deliberately excludes tokens and any role: authorization is decided by the server. */
export interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** Address awaiting verification, kept in memory only. */
  pendingEmail: string | null;
  /** Account-wide problem to show on the next auth screen, e.g. an expired session. */
  notice: AppErrorCode | null;
  register: (input: authService.RegistrationInput) => Promise<Result<{ needsVerification: boolean }>>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<Result>;
  requestPasswordReset: (email: string) => Promise<Result>;
  resendVerification: (email: string) => Promise<Result>;
  completeLink: (code: string) => Promise<Result<{ isRecovery: boolean }>>;
  updatePassword: (password: string) => Promise<Result>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessMode } = useAppState();
  const [initialized, setInitialized] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isRecovery, setIsRecovery] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState<AppErrorCode | null>(null);
  const signingOut = useRef(false);

  const markRecovery = useCallback((pending: boolean) => {
    setIsRecovery(pending);
    return setRecoveryPending(pending);
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    let active = true;
    let unsubscribe = () => {};
    let hadUser = false;
    const timer = setTimeout(() => setInitialized(true), RESTORE_TIMEOUT_MS);

    if (!client) {
      queueMicrotask(() => {
        if (active) setInitialized(true);
      });
    } else {
      // Register synchronously so deep-link auth events on cold start are never missed.
      // Supabase is the only source of session state. This callback must not call Supabase.
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        const next = session ? { id: session.user.id, email: session.user.email ?? '' } : null;
        setUser((prev) =>
          prev && next && prev.id === next.id && prev.email === next.email ? prev : next,
        );
        if (event === 'PASSWORD_RECOVERY') void markRecovery(true);
        // A leftover flag without a session must not affect a later sign-in.
        if (event === 'INITIAL_SESSION' && !next) void markRecovery(false);
        if (event === 'SIGNED_OUT') {
          void markRecovery(false);
          if (hadUser && !signingOut.current) setNotice('session_expired');
        }
        if (next) setPendingEmail(null);
        hadUser = next !== null;
        setInitialized(true);
      });
      unsubscribe = () => data.subscription.unsubscribe();

      (async () => {
        const recoveryPending = await getRecoveryPending();
        if (!active) return;
        if (recoveryPending && hadUser) setIsRecovery(true);
      })();
    }

    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (!client) return;
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    });

    return () => {
      active = false;
      clearTimeout(timer);
      unsubscribe();
      appStateSubscription.remove();
    };
  }, [markRecovery]);

  const register = useCallback(async (input: authService.RegistrationInput) => {
    const result = await authService.register(input);
    if (result.ok && result.data.needsVerification) setPendingEmail(input.email);
    return result;
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setNotice(null);
      const result = await authService.signIn(email, password);
      if (result.ok) await markRecovery(false);
      else if (result.error === 'email_not_confirmed') setPendingEmail(email);
      return result;
    },
    [markRecovery],
  );

  const signOut = useCallback(async () => {
    signingOut.current = true;
    try {
      const result = await authService.signOut();
      setPendingEmail(null);
      setNotice(null);
      return result;
    } finally {
      signingOut.current = false;
    }
  }, []);

  const updatePassword = useCallback(
    async (password: string) => {
      const result = await authService.updatePassword(password);
      if (result.ok) await markRecovery(false);
      return result;
    },
    [markRecovery],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status: deriveAuthStatus({
        initialized,
        hasUser: user !== null,
        isRecovery,
        pendingEmail,
        accessMode,
      }),
      user,
      pendingEmail,
      notice,
      register,
      signIn,
      signOut,
      requestPasswordReset: authService.requestPasswordReset,
      resendVerification: authService.resendVerification,
      completeLink: authService.exchangeLinkCode,
      updatePassword,
    }),
    [
      initialized,
      user,
      isRecovery,
      pendingEmail,
      accessMode,
      notice,
      register,
      signIn,
      signOut,
      updatePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
