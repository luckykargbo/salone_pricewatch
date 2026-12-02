import AsyncStorage from '@react-native-async-storage/async-storage';

import { ANNOUNCEMENT_CATEGORIES } from '@/data/announcementCategories';
import { resolveApiBaseUrl } from '@/services/dashboard/dashboardService';
import {
  AnnouncementCategory,
  AnnouncementsPayload,
  GovernmentAnnouncement,
} from '@/types/announcements';

export const ANNOUNCEMENTS_CACHE_KEY = '@salone_pricewatch/announcements_cache_v1';

const REQUEST_TIMEOUT_MS = 10000;

export type AnnouncementResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'network' | 'not_found' | 'server_error'; message: string };

/**
 * Strictly read-only citizen repository for official government announcements.
 * Citizens can never create, edit, approve, or change verification status from the mobile client.
 */
export interface AnnouncementRepository {
  fetchAnnouncements: () => Promise<AnnouncementResult<AnnouncementsPayload>>;
  fetchAnnouncementById: (id: string) => Promise<AnnouncementResult<GovernmentAnnouncement>>;
}

interface CachedAnnouncementsBlob {
  cachedAt: string;
  categories: AnnouncementCategory[];
  announcements: GovernmentAnnouncement[];
}

export function createUnconnectedAnnouncementsPayload(): AnnouncementsPayload {
  return {
    categories: ANNOUNCEMENT_CATEGORIES.filter((c) => c.isActive).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    ),
    announcements: [],
    meta: {
      source: 'unconnected',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
  };
}

export async function readCachedAnnouncements(): Promise<AnnouncementsPayload | null> {
  try {
    const raw = await AsyncStorage.getItem(ANNOUNCEMENTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedAnnouncementsBlob>;
    if (!Array.isArray(parsed.announcements)) return null;
    return {
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : [...ANNOUNCEMENT_CATEGORIES],
      announcements: parsed.announcements,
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

export async function writeCachedAnnouncements(payload: AnnouncementsPayload): Promise<void> {
  try {
    const blob: CachedAnnouncementsBlob = {
      cachedAt: payload.meta.lastUpdatedAt ?? new Date().toISOString(),
      categories: payload.categories,
      announcements: payload.announcements,
    };
    await AsyncStorage.setItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(blob));
  } catch {
    // Non-fatal cache fallback.
  }
}

export async function fetchAnnouncements(options?: {
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
}): Promise<AnnouncementResult<AnnouncementsPayload>> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);
  if (!baseUrl) {
    const cached = await readCachedAnnouncements();
    if (cached) return { ok: true, data: cached };
    return { ok: true, data: createUnconnectedAnnouncementsPayload() };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const response = await fetchFn(`${baseUrl}/api/v1/announcements`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });

    if (!response.ok) {
      const cached = await readCachedAnnouncements();
      if (cached) return { ok: true, data: cached };
      return {
        ok: false,
        code: 'server_error',
        message: 'Unable to load official announcements from the server right now.',
      };
    }

    const body = (await response.json()) as {
      categories?: AnnouncementCategory[];
      announcements?: GovernmentAnnouncement[];
      lastUpdatedAt?: string | null;
    };

    const payload: AnnouncementsPayload = {
      categories:
        Array.isArray(body.categories) && body.categories.length > 0
          ? body.categories
          : [...ANNOUNCEMENT_CATEGORIES],
      announcements: Array.isArray(body.announcements) ? body.announcements : [],
      meta: {
        source: 'backend',
        isCached: false,
        isBackendConnected: true,
        lastUpdatedAt: body.lastUpdatedAt ?? new Date().toISOString(),
      },
    };

    await writeCachedAnnouncements(payload);
    return { ok: true, data: payload };
  } catch {
    const cached = await readCachedAnnouncements();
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

export async function fetchAnnouncementById(
  announcementId: string,
  options?: { apiBaseUrl?: string; fetchImpl?: typeof fetch },
): Promise<AnnouncementResult<GovernmentAnnouncement>> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);

  if (baseUrl) {
    const fetchFn = options?.fetchImpl ?? fetch;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      : null;

    try {
      const response = await fetchFn(
        `${baseUrl}/api/v1/announcements/${encodeURIComponent(announcementId)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller?.signal,
        },
      );

      if (response.status === 404) {
        return { ok: false, code: 'not_found', message: 'Official announcement not found.' };
      }
      if (response.ok) {
        const record = (await response.json()) as GovernmentAnnouncement;
        return { ok: true, data: record };
      }
    } catch {
      // Fall through to cached lookup if available.
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  const cached = await readCachedAnnouncements();
  const match = cached?.announcements.find((a) => a.id === announcementId);
  if (match) return { ok: true, data: match };

  return {
    ok: false,
    code: 'not_found',
    message: 'This announcement could not be found or is no longer available.',
  };
}

export const defaultAnnouncementRepository: AnnouncementRepository = {
  fetchAnnouncements: () => fetchAnnouncements(),
  fetchAnnouncementById: (id) => fetchAnnouncementById(id),
};
