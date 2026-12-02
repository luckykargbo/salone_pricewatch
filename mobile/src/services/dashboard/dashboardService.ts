import { DISTRICTS } from '@/data/districts';
import { HomeDashboardData } from '@/types/dashboard';

export interface DashboardServiceResult {
  ok: true;
  data: HomeDashboardData;
}

export interface DashboardServiceError {
  ok: false;
  code: 'network' | 'offline' | 'server_error';
  message: string;
}

export type DashboardFetchResult = DashboardServiceResult | DashboardServiceError;

export interface DashboardRepository {
  fetchHomeDashboard: (districtCode: string | null) => Promise<DashboardFetchResult>;
}

const REQUEST_TIMEOUT_MS = 10000;

/**
 * Returns an honest, empty dashboard payload when no backend API URL is configured yet.
 * Never fabricates prices, announcements, or national statistics.
 */
export function createUnconnectedDashboardData(districtCode: string | null): HomeDashboardData {
  return {
    districtCode,
    overview: {
      commoditiesMonitored: null,
      latestVerifiedObservations: null,
      risingCount: null,
      fallingCount: null,
    },
    latestMarketPrices: [],
    priceMovements: [],
    officialAnnouncements: [],
    importantUpdates: [],
    unreadNotificationsCount: null,
    coverage: {
      districtsWithObservations: null,
      totalDistricts: DISTRICTS.length,
      lastSuccessfulUpdate: null,
      freshnessLabel: 'Backend data source not connected yet',
      isBackendConnected: false,
    },
  };
}

export function resolveApiBaseUrl(rawUrl?: string): string | null {
  const trimmed = (rawUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim();
  if (!trimmed) return null;
  if (!/^https?:\/\/[^\s/]+/i.test(trimmed)) return null;
  return trimmed.replace(/\/+$/, '');
}

/**
 * Fetches the citizen home dashboard summary from the planned FastAPI backend.
 * When `EXPO_PUBLIC_API_BASE_URL` is unset (current Phase 3 state before backend deployment),
 * returns a clearly marked unconnected empty payload without inventing any data.
 */
export async function fetchHomeDashboard(
  districtCode: string | null,
  options?: { apiBaseUrl?: string; fetchImpl?: typeof fetch },
): Promise<DashboardFetchResult> {
  const baseUrl = resolveApiBaseUrl(options?.apiBaseUrl);
  if (!baseUrl) {
    return {
      ok: true,
      data: createUnconnectedDashboardData(districtCode),
    };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const query = districtCode ? `?district=${encodeURIComponent(districtCode)}` : '';
  const url = `${baseUrl}/api/v1/dashboard/home${query}`;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const response = await fetchFn(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        code: 'server_error',
        message: 'Unable to load dashboard data from the server right now. Please try again.',
      };
    }

    const payload = (await response.json()) as Partial<HomeDashboardData>;
    const fallback = createUnconnectedDashboardData(districtCode);

    return {
      ok: true,
      data: {
        districtCode: payload.districtCode ?? districtCode,
        overview: payload.overview ?? fallback.overview,
        latestMarketPrices: Array.isArray(payload.latestMarketPrices)
          ? payload.latestMarketPrices
          : [],
        priceMovements: Array.isArray(payload.priceMovements) ? payload.priceMovements : [],
        officialAnnouncements: Array.isArray(payload.officialAnnouncements)
          ? payload.officialAnnouncements
          : [],
        importantUpdates: Array.isArray(payload.importantUpdates) ? payload.importantUpdates : [],
        unreadNotificationsCount:
          typeof payload.unreadNotificationsCount === 'number'
            ? payload.unreadNotificationsCount
            : null,
        coverage: {
          ...fallback.coverage,
          ...(payload.coverage ?? {}),
          isBackendConnected: true,
        },
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network',
      message: 'Could not reach Salone PriceWatch servers. Check your internet connection and retry.',
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export const defaultDashboardRepository: DashboardRepository = {
  fetchHomeDashboard: (districtCode) => fetchHomeDashboard(districtCode),
};
