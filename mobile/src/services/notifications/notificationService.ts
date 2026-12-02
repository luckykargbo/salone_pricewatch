import AsyncStorage from '@react-native-async-storage/async-storage';

import { resolveApiBaseUrl } from '@/services/dashboard/dashboardService';
import {
  CommoditySubscription,
  ExtendedNotificationPreferences,
  NotificationItem,
  NotificationsPayload,
} from '@/types/notifications';

import {
  deduplicateNotifications,
  DEFAULT_EXTENDED_PREFERENCES,
} from './notificationRules';

export const NOTIFICATIONS_CACHE_KEY = '@salone_pricewatch/notifications_cache_v1';
export const SUBSCRIPTIONS_STORAGE_KEY = '@salone_pricewatch/commodity_subscriptions_v1';
export const EXTENDED_PREFS_STORAGE_KEY = '@salone_pricewatch/extended_notification_prefs_v1';

const REQUEST_TIMEOUT_MS = 10000;

export type NotificationServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'network' | 'unauthorized' | 'server_error'; message: string };

export interface NotificationRepository {
  fetchNotifications: (userId: string | null) => Promise<NotificationServiceResult<NotificationsPayload>>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (notificationId: string) => Promise<void>;
  getSubscriptions: (userId: string) => Promise<CommoditySubscription[]>;
  saveSubscription: (sub: CommoditySubscription) => Promise<CommoditySubscription[]>;
  removeSubscription: (userId: string, commodityId: string) => Promise<CommoditySubscription[]>;
  getExtendedPreferences: (userId: string) => Promise<ExtendedNotificationPreferences>;
  saveExtendedPreferences: (
    userId: string,
    prefs: ExtendedNotificationPreferences,
  ) => Promise<ExtendedNotificationPreferences>;
}

interface CachedNotificationsBlob {
  cachedAt: string;
  items: NotificationItem[];
}

export async function readCachedNotifications(): Promise<NotificationsPayload | null> {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATIONS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedNotificationsBlob>;
    if (!Array.isArray(parsed.items)) return null;
    return {
      items: deduplicateNotifications([], parsed.items),
      meta: {
        source: 'cache',
        isCached: true,
        isBackendConnected: false,
        lastUpdatedAt: typeof parsed.cachedAt === 'string' ? parsed.cachedAt : null,
      },
    };
  } catch {
    return null;
  }
}

export async function writeCachedNotifications(
  items: NotificationItem[],
  cachedAt: string = new Date().toISOString(),
): Promise<void> {
  try {
    const deduped = deduplicateNotifications([], items);
    await AsyncStorage.setItem(
      NOTIFICATIONS_CACHE_KEY,
      JSON.stringify({ cachedAt, items: deduped }),
    );
  } catch {
    // Non-fatal cache write failure.
  }
}

export async function fetchNotifications(
  userId: string | null,
  options?: { apiBaseUrl?: string; fetchImpl?: typeof fetch },
): Promise<NotificationServiceResult<NotificationsPayload>> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);
  if (!baseUrl) {
    const cached = await readCachedNotifications();
    if (cached) return { ok: true, data: cached };
    return {
      ok: true,
      data: {
        items: [],
        meta: {
          source: 'unconnected',
          isCached: false,
          isBackendConnected: false,
          lastUpdatedAt: null,
        },
      },
    };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    const response = await fetchFn(`${baseUrl}/api/v1/notifications${query}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });

    if (!response.ok) {
      const cached = await readCachedNotifications();
      if (cached) return { ok: true, data: cached };
      return {
        ok: false,
        code: 'server_error',
        message: 'Unable to load notifications from the server right now.',
      };
    }

    const body = (await response.json()) as {
      items?: NotificationItem[];
      lastUpdatedAt?: string | null;
    };

    const existing = await readCachedNotifications();
    const deduped = deduplicateNotifications(
      existing?.items ?? [],
      Array.isArray(body.items) ? body.items : [],
    );
    const lastUpdatedAt = body.lastUpdatedAt ?? new Date().toISOString();
    await writeCachedNotifications(deduped, lastUpdatedAt);

    return {
      ok: true,
      data: {
        items: deduped,
        meta: {
          source: 'backend',
          isCached: false,
          isBackendConnected: true,
          lastUpdatedAt,
        },
      },
    };
  } catch {
    const cached = await readCachedNotifications();
    if (cached) return { ok: true, data: cached };
    return {
      ok: false,
      code: 'network',
      message: 'Could not reach Salone PriceWatch servers. Check your connection and retry.',
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function getUserSubscriptions(userId: string): Promise<CommoditySubscription[]> {
  try {
    const raw = await AsyncStorage.getItem(`${SUBSCRIPTIONS_STORAGE_KEY}:${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommoditySubscription[]) : [];
  } catch {
    return [];
  }
}

export async function upsertUserSubscription(
  sub: CommoditySubscription,
): Promise<CommoditySubscription[]> {
  const existing = await getUserSubscriptions(sub.userId);
  const filtered = existing.filter((item) => item.commodityId !== sub.commodityId);
  const next = [sub, ...filtered];
  try {
    await AsyncStorage.setItem(`${SUBSCRIPTIONS_STORAGE_KEY}:${sub.userId}`, JSON.stringify(next));
  } catch {
    // Non-fatal fallback.
  }
  return next;
}

export async function removeUserSubscription(
  userId: string,
  commodityId: string,
): Promise<CommoditySubscription[]> {
  const existing = await getUserSubscriptions(userId);
  const next = existing.filter((item) => item.commodityId !== commodityId);
  try {
    await AsyncStorage.setItem(`${SUBSCRIPTIONS_STORAGE_KEY}:${userId}`, JSON.stringify(next));
  } catch {
    // Non-fatal fallback.
  }
  return next;
}

export async function getUserExtendedPreferences(
  userId: string,
): Promise<ExtendedNotificationPreferences> {
  try {
    const raw = await AsyncStorage.getItem(`${EXTENDED_PREFS_STORAGE_KEY}:${userId}`);
    if (!raw) return { ...DEFAULT_EXTENDED_PREFERENCES };
    return {
      ...DEFAULT_EXTENDED_PREFERENCES,
      ...(JSON.parse(raw) as Partial<ExtendedNotificationPreferences>),
    };
  } catch {
    return { ...DEFAULT_EXTENDED_PREFERENCES };
  }
}

export async function saveUserExtendedPreferences(
  userId: string,
  prefs: ExtendedNotificationPreferences,
): Promise<ExtendedNotificationPreferences> {
  try {
    await AsyncStorage.setItem(`${EXTENDED_PREFS_STORAGE_KEY}:${userId}`, JSON.stringify(prefs));
  } catch {
    // Non-fatal fallback.
  }
  return prefs;
}

export const defaultNotificationRepository: NotificationRepository = {
  fetchNotifications: (userId) => fetchNotifications(userId),
  markAsRead: async (notificationId) => {
    const cached = await readCachedNotifications();
    if (!cached) return;
    const updated = cached.items.map((item) =>
      item.id === notificationId ? { ...item, isRead: true } : item,
    );
    await writeCachedNotifications(updated, cached.meta.lastUpdatedAt ?? undefined);
  },
  markAllAsRead: async () => {
    const cached = await readCachedNotifications();
    if (!cached) return;
    const updated = cached.items.map((item) => ({ ...item, isRead: true }));
    await writeCachedNotifications(updated, cached.meta.lastUpdatedAt ?? undefined);
  },
  dismissNotification: async (notificationId) => {
    const cached = await readCachedNotifications();
    if (!cached) return;
    const updated = cached.items.filter((item) => item.id !== notificationId);
    await writeCachedNotifications(updated, cached.meta.lastUpdatedAt ?? undefined);
  },
  getSubscriptions: (userId) => getUserSubscriptions(userId),
  saveSubscription: (sub) => upsertUserSubscription(sub),
  removeSubscription: (userId, commodityId) => removeUserSubscription(userId, commodityId),
  getExtendedPreferences: (userId) => getUserExtendedPreferences(userId),
  saveExtendedPreferences: (userId, prefs) => saveUserExtendedPreferences(userId, prefs),
};
