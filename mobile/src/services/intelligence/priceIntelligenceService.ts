import AsyncStorage from '@react-native-async-storage/async-storage';

import { resolveApiBaseUrl } from '@/services/dashboard/dashboardService';
import {
  AnalysisPeriod,
  CustomDateRange,
  PriceIntelligencePayload,
  PriceObservationRecord,
} from '@/types/intelligence';

export const INTELLIGENCE_CACHE_PREFIX = '@salone_pricewatch/intelligence_cache_v1';

const REQUEST_TIMEOUT_MS = 10000;

export type IntelligenceResult =
  | { ok: true; data: PriceIntelligencePayload }
  | { ok: false; code: 'network' | 'server_error'; message: string };

export interface PriceIntelligenceRepository {
  fetchHistory: (params: {
    commodityId: string;
    period: AnalysisPeriod;
    districtId?: string | null;
    marketId?: string | null;
    customRange?: CustomDateRange;
    signal?: AbortSignal;
  }) => Promise<IntelligenceResult>;
}

interface CachedIntelligenceBlob {
  cachedAt: string;
  commodityId: string;
  observations: PriceObservationRecord[];
}

export function buildCacheKey(
  commodityId: string,
  period: AnalysisPeriod,
  districtId?: string | null,
): string {
  return `${INTELLIGENCE_CACHE_PREFIX}:${commodityId}:${period}:${districtId ?? 'all'}`;
}

export async function readCachedIntelligence(
  commodityId: string,
  period: AnalysisPeriod,
  districtId?: string | null,
): Promise<PriceIntelligencePayload | null> {
  try {
    const raw = await AsyncStorage.getItem(buildCacheKey(commodityId, period, districtId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedIntelligenceBlob>;
    if (!Array.isArray(parsed.observations)) return null;
    return {
      commodityId,
      observations: parsed.observations,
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

export async function writeCachedIntelligence(
  commodityId: string,
  period: AnalysisPeriod,
  districtId: string | null | undefined,
  observations: PriceObservationRecord[],
  cachedAt: string = new Date().toISOString(),
): Promise<void> {
  try {
    const blob: CachedIntelligenceBlob = { cachedAt, commodityId, observations };
    await AsyncStorage.setItem(
      buildCacheKey(commodityId, period, districtId),
      JSON.stringify(blob),
    );
  } catch {
    // Non-fatal cache write fallback.
  }
}

export function createUnconnectedIntelligencePayload(
  commodityId: string,
): PriceIntelligencePayload {
  return {
    commodityId,
    observations: [],
    meta: {
      source: 'unconnected',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
  };
}

/**
 * Fetches observed historical market records from the planned FastAPI endpoint:
 * `GET /api/v1/prices/history?commodity_id=...&period=...&district_id=...`
 *
 * When `EXPO_PUBLIC_API_BASE_URL` is unset, returns cached data if present or an honest
 * unconnected empty payload with zero fabricated observations.
 */
export async function fetchPriceHistory(
  params: {
    commodityId: string;
    period: AnalysisPeriod;
    districtId?: string | null;
    marketId?: string | null;
    customRange?: CustomDateRange;
    signal?: AbortSignal;
  },
  options?: { apiBaseUrl?: string; fetchImpl?: typeof fetch },
): Promise<IntelligenceResult> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);
  if (!baseUrl) {
    const cached = await readCachedIntelligence(
      params.commodityId,
      params.period,
      params.districtId,
    );
    if (cached) return { ok: true, data: cached };
    return { ok: true, data: createUnconnectedIntelligencePayload(params.commodityId) };
  }

  const query = new URLSearchParams({
    commodity_id: params.commodityId,
    period: params.period,
  });
  if (params.districtId) query.set('district_id', params.districtId);
  if (params.marketId) query.set('market_id', params.marketId);
  if (params.period === 'custom' && params.customRange) {
    query.set('start_date', params.customRange.startDate);
    query.set('end_date', params.customRange.endDate);
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const response = await fetchFn(`${baseUrl}/api/v1/prices/history?${query.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: params.signal ?? controller?.signal,
    });

    if (!response.ok) {
      const cached = await readCachedIntelligence(
        params.commodityId,
        params.period,
        params.districtId,
      );
      if (cached) return { ok: true, data: cached };
      return {
        ok: false,
        code: 'server_error',
        message: 'Unable to load historical price records from the server right now.',
      };
    }

    const body = (await response.json()) as {
      observations?: PriceObservationRecord[];
      lastUpdatedAt?: string | null;
    };

    const observations = Array.isArray(body.observations) ? body.observations : [];
    const lastUpdatedAt = body.lastUpdatedAt ?? new Date().toISOString();
    await writeCachedIntelligence(
      params.commodityId,
      params.period,
      params.districtId,
      observations,
      lastUpdatedAt,
    );

    return {
      ok: true,
      data: {
        commodityId: params.commodityId,
        observations,
        meta: {
          source: 'backend',
          isCached: false,
          isBackendConnected: true,
          lastUpdatedAt,
        },
      },
    };
  } catch {
    const cached = await readCachedIntelligence(
      params.commodityId,
      params.period,
      params.districtId,
    );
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

export const defaultPriceIntelligenceRepository: PriceIntelligenceRepository = {
  fetchHistory: (params) => fetchPriceHistory(params),
};
