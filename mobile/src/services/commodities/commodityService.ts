import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CATALOGUE_CATEGORIES,
  createRegistryCatalogueItems,
  getCategoryById,
} from '@/data/commodityCatalogue';
import { resolveApiBaseUrl } from '@/services/dashboard/dashboardService';
import {
  CatalogueCategory,
  CataloguePayload,
  CommodityCatalogueItem,
  CommodityDetailRecord,
} from '@/types/commodities';

import { getRelatedCommodities } from './commodityFilter';

export const CATALOGUE_CACHE_KEY = '@salone_pricewatch/catalogue_cache_v1';

const REQUEST_TIMEOUT_MS = 10000;

export type CommodityResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'network' | 'not_found' | 'server_error'; message: string };

export interface CommodityRepository {
  fetchCatalogue: () => Promise<CommodityResult<CataloguePayload>>;
  fetchCommodityDetail: (commodityId: string) => Promise<CommodityResult<CommodityDetailRecord>>;
}

interface CachedCatalogueBlob {
  cachedAt: string;
  categories: CatalogueCategory[];
  items: CommodityCatalogueItem[];
}

export function createRegistryPayload(): CataloguePayload {
  return {
    categories: CATALOGUE_CATEGORIES.filter((c) => c.isActive).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    ),
    items: createRegistryCatalogueItems(),
    meta: {
      source: 'registry',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
  };
}

export async function readCachedCatalogue(): Promise<CataloguePayload | null> {
  try {
    const raw = await AsyncStorage.getItem(CATALOGUE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedCatalogueBlob>;
    if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.items)) return null;
    return {
      categories: parsed.categories,
      items: parsed.items,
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

export async function writeCachedCatalogue(payload: CataloguePayload): Promise<void> {
  try {
    const blob: CachedCatalogueBlob = {
      cachedAt: payload.meta.lastUpdatedAt ?? new Date().toISOString(),
      categories: payload.categories,
      items: payload.items,
    };
    await AsyncStorage.setItem(CATALOGUE_CACHE_KEY, JSON.stringify(blob));
  } catch {
    // Non-fatal cache write failure.
  }
}

export async function fetchCommodityCatalogue(options?: {
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
}): Promise<CommodityResult<CataloguePayload>> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);
  if (!baseUrl) {
    const cached = await readCachedCatalogue();
    if (cached) {
      return { ok: true, data: cached };
    }
    return { ok: true, data: createRegistryPayload() };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const response = await fetchFn(`${baseUrl}/api/v1/commodities`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });

    if (!response.ok) {
      const cached = await readCachedCatalogue();
      if (cached) return { ok: true, data: cached };
      return {
        ok: false,
        code: 'server_error',
        message: 'Unable to load the commodity catalogue from the server right now.',
      };
    }

    const body = (await response.json()) as {
      categories?: CatalogueCategory[];
      items?: CommodityCatalogueItem[];
      lastUpdatedAt?: string | null;
    };

    const payload: CataloguePayload = {
      categories:
        Array.isArray(body.categories) && body.categories.length > 0
          ? body.categories
          : [...CATALOGUE_CATEGORIES],
      items: Array.isArray(body.items) ? body.items : [],
      meta: {
        source: 'backend',
        isCached: false,
        isBackendConnected: true,
        lastUpdatedAt: body.lastUpdatedAt ?? new Date().toISOString(),
      },
    };

    await writeCachedCatalogue(payload);
    return { ok: true, data: payload };
  } catch {
    const cached = await readCachedCatalogue();
    if (cached) return { ok: true, data: cached };
    return {
      ok: false,
      code: 'network',
      message: 'Could not reach Salone PriceWatch servers. Check your connection and try again.',
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function fetchCommodityDetail(
  commodityId: string,
  options?: { apiBaseUrl?: string; fetchImpl?: typeof fetch },
): Promise<CommodityResult<CommodityDetailRecord>> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);

  if (baseUrl) {
    const fetchFn = options?.fetchImpl ?? fetch;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      : null;

    try {
      const response = await fetchFn(
        `${baseUrl}/api/v1/commodities/${encodeURIComponent(commodityId)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller?.signal,
        },
      );

      if (response.status === 404) {
        return { ok: false, code: 'not_found', message: 'Commodity not found in the catalogue.' };
      }
      if (response.ok) {
        const record = (await response.json()) as CommodityDetailRecord;
        return { ok: true, data: record };
      }
    } catch {
      // Fall through to cached/registry lookup if available.
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  const fallback = (await readCachedCatalogue()) ?? createRegistryPayload();
  const match = fallback.items.find((item) => item.commodity.id === commodityId);
  if (!match) {
    return {
      ok: false,
      code: 'not_found',
      message: 'This commodity could not be found in the catalogue.',
    };
  }

  return {
    ok: true,
    data: {
      commodity: match.commodity,
      category: getCategoryById(match.commodity.categoryId, fallback.categories),
      latestVerifiedObservation: match.latestVerifiedObservation,
      observations: match.latestObservation ? [match.latestObservation] : [],
      historicalObservations: [],
      relatedCommodities: getRelatedCommodities(match.commodity, fallback.items, 4),
    },
  };
}

export const defaultCommodityRepository: CommodityRepository = {
  fetchCatalogue: () => fetchCommodityCatalogue(),
  fetchCommodityDetail: (commodityId) => fetchCommodityDetail(commodityId),
};
