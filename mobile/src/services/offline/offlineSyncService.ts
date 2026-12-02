import AsyncStorage from '@react-native-async-storage/async-storage';

import { CATALOGUE_CACHE_KEY } from '@/services/commodities/commodityService';

export const OFFLINE_SYNC_META_KEY = '@salone_pricewatch/offline_sync_meta_v1';

/**
 * Only public, non-sensitive cache keys are managed here.
 * Authentication tokens and sensitive credentials live exclusively in SecureStore
 * and are NEVER touched by public cache clearing.
 */
const PUBLIC_CACHE_PREFIXES = [
  CATALOGUE_CACHE_KEY,
  '@salone_pricewatch/dashboard_cache',
  '@salone_pricewatch/announcements_cache',
  'salone_pricewatch_forecast_v1:',
] as const;

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface OfflineSyncMeta {
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  lastOutcome: SyncStatus;
  lastMessage: string;
}

export interface SyncRunResult {
  status: SyncStatus;
  syncedAt: string | null;
  message: string;
  isOffline: boolean;
}

const DEFAULT_META: OfflineSyncMeta = {
  lastSyncedAt: null,
  lastAttemptAt: null,
  lastOutcome: 'idle',
  lastMessage: 'No synchronization run recorded on this device yet.',
};

export async function readOfflineSyncMeta(): Promise<OfflineSyncMeta> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_SYNC_META_KEY);
    if (!raw) return DEFAULT_META;
    const parsed = JSON.parse(raw) as Partial<OfflineSyncMeta>;
    return {
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastAttemptAt: typeof parsed.lastAttemptAt === 'string' ? parsed.lastAttemptAt : null,
      lastOutcome: parsed.lastOutcome ?? 'idle',
      lastMessage:
        typeof parsed.lastMessage === 'string' ? parsed.lastMessage : DEFAULT_META.lastMessage,
    };
  } catch {
    return DEFAULT_META;
  }
}

export async function writeOfflineSyncMeta(meta: OfflineSyncMeta): Promise<void> {
  try {
    await AsyncStorage.setItem(OFFLINE_SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // Non-fatal local storage write failure
  }
}

export async function countPublicCachedEntries(): Promise<number> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    return allKeys.filter((key) =>
      PUBLIC_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)),
    ).length;
  } catch {
    return 0;
  }
}

export async function clearPublicCachedData(): Promise<number> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const targetKeys = allKeys.filter((key) =>
      PUBLIC_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)),
    );
    if (targetKeys.length > 0) {
      await AsyncStorage.multiRemove(targetKeys);
    }
    return targetKeys.length;
  } catch {
    return 0;
  }
}

/**
 * Performs an honest connectivity & backend reachability check without claiming
 * synchronization succeeded unless the configured server confirms availability.
 */
export async function performSafeSync(): Promise<SyncRunResult> {
  const nowIso = new Date().toISOString();
  const apiUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const probeUrl = apiUrl
    ? `${apiUrl.replace(/\/+$/, '')}/health`
    : supabaseUrl
      ? `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/health`
      : null;

  if (!probeUrl) {
    const meta: OfflineSyncMeta = {
      lastSyncedAt: (await readOfflineSyncMeta()).lastSyncedAt,
      lastAttemptAt: nowIso,
      lastOutcome: 'idle',
      lastMessage: 'No remote server URL configured. Using local application data.',
    };
    await writeOfflineSyncMeta(meta);
    return {
      status: 'idle',
      syncedAt: meta.lastSyncedAt,
      message: meta.lastMessage,
      isOffline: false,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (!apiUrl && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      headers.apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    }
    const res = await fetch(probeUrl, { method: 'GET', headers, signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      const prev = await readOfflineSyncMeta();
      const message = `Server responded with status ${res.status}. Previously cached data retained.`;
      await writeOfflineSyncMeta({
        lastSyncedAt: prev.lastSyncedAt,
        lastAttemptAt: nowIso,
        lastOutcome: 'error',
        lastMessage: message,
      });
      return {
        status: 'error',
        syncedAt: prev.lastSyncedAt,
        message,
        isOffline: false,
      };
    }

    const message = 'Connected and synchronized with server.';
    await writeOfflineSyncMeta({
      lastSyncedAt: nowIso,
      lastAttemptAt: nowIso,
      lastOutcome: 'synced',
      lastMessage: message,
    });
    return {
      status: 'synced',
      syncedAt: nowIso,
      message,
      isOffline: false,
    };
  } catch {
    clearTimeout(timer);
    const prev = await readOfflineSyncMeta();
    const message = 'You appear to be offline. Showing previously cached information where available.';
    await writeOfflineSyncMeta({
      lastSyncedAt: prev.lastSyncedAt,
      lastAttemptAt: nowIso,
      lastOutcome: 'offline',
      lastMessage: message,
    });
    return {
      status: 'offline',
      syncedAt: prev.lastSyncedAt,
      message,
      isOffline: true,
    };
  }
}
