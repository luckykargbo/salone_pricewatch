import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/constants/app';
import { AccessMode } from '@/types';

export async function getOnboardingCompleted(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
    return value === 'true';
  } catch {
    return false;
  }
}

export async function setOnboardingCompleted(completed: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, completed ? 'true' : 'false');
  } catch {
    // Non-fatal: app remains usable even if local persistence is unavailable.
  }
}

export async function getAccessMode(): Promise<AccessMode> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.USER_ACCESS_MODE);
    return value === 'guest' ? 'guest' : 'unselected';
  } catch {
    return 'unselected';
  }
}

export async function setAccessMode(mode: AccessMode): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_ACCESS_MODE, mode);
  } catch {
    // Non-fatal storage fallback.
  }
}

/** A flag only (no credentials): an emailed reset link was opened but no new password set yet. */
export async function getRecoveryPending(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(STORAGE_KEYS.PASSWORD_RECOVERY_PENDING)) === 'true';
  } catch {
    return false;
  }
}

export async function setRecoveryPending(pending: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PASSWORD_RECOVERY_PENDING, pending ? 'true' : 'false');
  } catch {
    // Non-fatal storage fallback.
  }
}

export async function resetOnboardingState(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ONBOARDING_COMPLETED,
      STORAGE_KEYS.USER_ACCESS_MODE,
    ]);
  } catch {
    // Non-fatal storage fallback.
  }
}
