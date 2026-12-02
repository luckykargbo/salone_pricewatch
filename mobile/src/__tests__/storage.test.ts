import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/constants/app';
import {
  getAccessMode,
  getOnboardingCompleted,
  resetOnboardingState,
  setAccessMode,
  setOnboardingCompleted,
} from '@/utils/storage';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => (key in store ? store[key] : null)),
    setItem: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    multiRemove: jest.fn(async (keys: string[]) => {
      keys.forEach((k) => {
        delete store[k];
      });
    }),
    clear: jest.fn(async () => {
      Object.keys(store).forEach((k) => delete store[k]);
    }),
  };
});

describe('Phase 1 persistence utilities (onboarding & guest mode)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as unknown as { clear: () => Promise<void> }).clear();
  });

  it('defaults onboarding completion to false when unset', async () => {
    const completed = await getOnboardingCompleted();
    expect(completed).toBe(false);
  });

  it('persists onboarding completion state', async () => {
    await setOnboardingCompleted(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.ONBOARDING_COMPLETED, 'true');
    expect(await getOnboardingCompleted()).toBe(true);
  });

  it('persists guest access mode and resets cleanly', async () => {
    expect(await getAccessMode()).toBe('unselected');
    await setAccessMode('guest');
    expect(await getAccessMode()).toBe('guest');

    await resetOnboardingState();
    expect(await getOnboardingCompleted()).toBe(false);
    expect(await getAccessMode()).toBe('unselected');
  });
});
