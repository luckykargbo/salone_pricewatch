import { useCallback, useEffect, useState } from 'react';

import { getDistrict } from '@/data/districts';
import { useAccount } from '@/stores/accountStore';
import { useAuth } from '@/stores/authStore';

import { extractFirstName, getSavedGuestDistrict, setSavedGuestDistrict } from './utils';

export interface CitizenHomeContext {
  isAuthenticated: boolean;
  firstName: string | null;
  selectedDistrictCode: string | null;
  selectedDistrictName: string | null;
  setSelectedDistrictCode: (districtCode: string | null) => Promise<void>;
  isDistrictHydrated: boolean;
}

/**
 * Safely reads Phase 2 AuthProvider / AccountProvider when mounted in the tree,
 * and gracefully falls back to guest mode while Phase 2 layout wiring is in progress.
 */
function useOptionalAuth() {
  try {
    return useAuth();
  } catch {
    return null;
  }
}

function useOptionalAccount() {
  try {
    return useAccount();
  } catch {
    return null;
  }
}

export function useCitizenContext(): CitizenHomeContext {
  const auth = useOptionalAuth();
  const account = useOptionalAccount();

  const isAuthenticated = auth?.status === 'authenticated';
  const profileDistrict = isAuthenticated ? (account?.profile?.districtCode ?? null) : null;
  const firstName = isAuthenticated ? extractFirstName(account?.profile?.fullName) : null;

  const [guestDistrictCode, setGuestDistrictCode] = useState<string | null>(null);
  const [isDistrictHydrated, setIsDistrictHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    getSavedGuestDistrict().then((saved) => {
      if (!active) return;
      setGuestDistrictCode(saved);
      setIsDistrictHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedDistrictCode = isAuthenticated
    ? (profileDistrict ?? guestDistrictCode)
    : guestDistrictCode;

  const selectedDistrictName = getDistrict(selectedDistrictCode)?.name ?? null;

  const setSelectedDistrictCode = useCallback(
    async (districtCode: string | null) => {
      setGuestDistrictCode(districtCode);
      await setSavedGuestDistrict(districtCode);
      if (isAuthenticated && account) {
        await account.save({ districtCode });
      }
    },
    [isAuthenticated, account],
  );

  return {
    isAuthenticated,
    firstName,
    selectedDistrictCode,
    selectedDistrictName,
    setSelectedDistrictCode,
    isDistrictHydrated,
  };
}
