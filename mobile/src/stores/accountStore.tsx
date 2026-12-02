import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  CitizenProfile,
  fetchProfile,
  ProfilePatch,
  updateProfile,
} from '@/services/account/accountService';
import { AppErrorCode, fail, Result } from '@/services/auth/authErrors';

import { useAuth } from './authStore';

interface AccountContextValue {
  /** Null while loading, after an error, or when nobody is signed in. */
  profile: CitizenProfile | null;
  error: AppErrorCode | null;
  reload: () => void;
  save: (patch: ProfilePatch) => Promise<Result<CitizenProfile>>;
}

/** Results are tagged with their owner so one citizen's data can never be shown to another. */
interface LoadState {
  userId: string;
  profile: CitizenProfile | null;
  error: AppErrorCode | null;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { status, user } = useAuth();
  const userId = status === 'authenticated' ? (user?.id ?? null) : null;
  const [state, setState] = useState<LoadState | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchProfile(userId).then((result) => {
      if (!active) return;
      setState({
        userId,
        profile: result.ok ? result.data : null,
        error: result.ok ? null : result.error,
      });
    });
    return () => {
      active = false;
      setState(null);
    };
  }, [userId, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const save = useCallback(
    async (patch: ProfilePatch) => {
      if (!userId) return fail('session_expired');
      const result = await updateProfile(userId, patch);
      if (result.ok) {
        setState((prev) =>
          prev?.userId === userId ? { userId, profile: result.data, error: null } : prev,
        );
      }
      return result;
    },
    [userId],
  );

  const current = state && state.userId === userId ? state : null;
  const value = useMemo<AccountContextValue>(
    () => ({
      profile: current?.profile ?? null,
      error: current?.error ?? null,
      reload,
      save,
    }),
    [current, reload, save],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
};

export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useAccount must be used inside AccountProvider');
  return value;
}
