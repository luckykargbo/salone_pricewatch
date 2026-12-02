import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { AccessMode } from '@/types';
import {
  getAccessMode,
  getOnboardingCompleted,
  resetOnboardingState,
  setAccessMode as persistAccessMode,
  setOnboardingCompleted as persistOnboardingCompleted,
} from '@/utils/storage';

interface AppStateContextValue {
  isHydrated: boolean;
  hasCompletedOnboarding: boolean;
  accessMode: AccessMode;
  completeOnboarding: () => Promise<void>;
  enterGuestMode: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue>({
  isHydrated: false,
  hasCompletedOnboarding: false,
  accessMode: 'unselected',
  completeOnboarding: async () => undefined,
  enterGuestMode: async () => undefined,
  resetOnboarding: async () => undefined,
});

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [accessMode, setAccessModeState] = useState<AccessMode>('unselected');

  useEffect(() => {
    let active = true;
    (async () => {
      const [onboardingDone, savedAccessMode] = await Promise.all([
        getOnboardingCompleted(),
        getAccessMode(),
      ]);
      if (!active) return;
      setHasCompletedOnboarding(onboardingDone);
      setAccessModeState(savedAccessMode);
      setIsHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(true);
    await persistOnboardingCompleted(true);
  }, []);

  const enterGuestMode = useCallback(async () => {
    setHasCompletedOnboarding(true);
    setAccessModeState('guest');
    await Promise.all([persistOnboardingCompleted(true), persistAccessMode('guest')]);
  }, []);

  const resetOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(false);
    setAccessModeState('unselected');
    await resetOnboardingState();
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      isHydrated,
      hasCompletedOnboarding,
      accessMode,
      completeOnboarding,
      enterGuestMode,
      resetOnboarding,
    }),
    [isHydrated, hasCompletedOnboarding, accessMode, completeOnboarding, enterGuestMode, resetOnboarding],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = (): AppStateContextValue => useContext(AppStateContext);
