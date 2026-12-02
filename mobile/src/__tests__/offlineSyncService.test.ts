import AsyncStorage from '@react-native-async-storage/async-storage';

import { CATALOGUE_CACHE_KEY } from '@/services/commodities/commodityService';
import {
  clearPublicCachedData,
  countPublicCachedEntries,
  OFFLINE_SYNC_META_KEY,
  performSafeSync,
  readOfflineSyncMeta,
} from '@/services/offline/offlineSyncService';
import {
  loadSavedThemePreference,
  saveThemePreference,
} from '@/services/preferences/appPreferencesService';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

describe('Phase 10 Preferences & Offline Sync Service', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it('persists and loads theme preference safely', async () => {
    expect(await loadSavedThemePreference()).toBeNull();
    await saveThemePreference('dark');
    expect(await loadSavedThemePreference()).toBe('dark');
    await saveThemePreference('system');
    expect(await loadSavedThemePreference()).toBe('system');
  });

  it('counts and clears only public cache entries without touching auth/preferences keys', async () => {
    await AsyncStorage.setItem(CATALOGUE_CACHE_KEY, '{"items":[]}');
    await AsyncStorage.setItem('salone_pricewatch_forecast_v1:rice:7', '{}');
    await AsyncStorage.setItem('@salone_pricewatch/theme_preference', 'dark');

    expect(await countPublicCachedEntries()).toBe(2);
    const removed = await clearPublicCachedData();
    expect(removed).toBe(2);
    expect(await countPublicCachedEntries()).toBe(0);
    // Theme preference must remain intact
    expect(await AsyncStorage.getItem('@salone_pricewatch/theme_preference')).toBe('dark');
  });

  it('records honest offline state when remote server cannot be reached', async () => {
    const prevApi = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://127.0.0.1:9999';
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network request failed')) as unknown as typeof fetch;

    const result = await performSafeSync();
    expect(result.status).toBe('offline');
    expect(result.isOffline).toBe(true);
    expect(result.syncedAt).toBeNull();

    const stored = await readOfflineSyncMeta();
    expect(stored.lastOutcome).toBe('offline');
    expect(await AsyncStorage.getItem(OFFLINE_SYNC_META_KEY)).toBeTruthy();

    process.env.EXPO_PUBLIC_API_BASE_URL = prevApi;
  });

  it('records synced timestamp only when server confirms HTTP 200', async () => {
    const prevApi = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.sl';
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 }) as unknown as typeof fetch;

    const result = await performSafeSync();
    expect(result.status).toBe('synced');
    expect(result.isOffline).toBe(false);
    expect(result.syncedAt).toBeTruthy();

    process.env.EXPO_PUBLIC_API_BASE_URL = prevApi;
  });
});
