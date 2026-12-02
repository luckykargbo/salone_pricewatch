import { DISTRICTS } from '@/data/districts';
import {
  calculateSafePercentageChange,
  extractFirstName,
  formatLeonePrice,
  getTimeOfDayGreeting,
  HOME_CATEGORY_SHORTCUTS,
} from '@/features/home/utils';
import {
  createUnconnectedDashboardData,
  fetchHomeDashboard,
} from '@/services/dashboard/dashboardService';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

describe('Phase 3 dashboard utilities', () => {
  it('returns time-of-day greetings accurately', () => {
    expect(getTimeOfDayGreeting(new Date('2026-06-01T08:00:00'))).toBe('Good morning!');
    expect(getTimeOfDayGreeting(new Date('2026-06-01T14:00:00'))).toBe('Good afternoon!');
    expect(getTimeOfDayGreeting(new Date('2026-06-01T19:30:00'))).toBe('Good evening!');
  });

  it('extracts first name safely without inventing values', () => {
    expect(extractFirstName('Aminata Kamara')).toBe('Aminata');
    expect(extractFirstName('  Ibrahim  ')).toBe('Ibrahim');
    expect(extractFirstName('')).toBeNull();
    expect(extractFirstName(null)).toBeNull();
  });

  it('formats Leone currency values consistently', () => {
    expect(formatLeonePrice(45)).toBe('NLe 45.00');
    expect(formatLeonePrice(1250.5)).toBe('NLe 1,250.50');
    expect(formatLeonePrice(Number.NaN)).toBe('NLe —');
  });

  it('calculates percentage changes only for comparable units', () => {
    expect(calculateSafePercentageChange(100, 115, 'kg', 'kg')).toBe(15);
    expect(calculateSafePercentageChange(100, 90, 'Litre', 'litre')).toBe(-10);
    // Incompatible units must never be compared
    expect(calculateSafePercentageChange(100, 1200, 'kg', '50kg bag')).toBeNull();
    expect(calculateSafePercentageChange(0, 50, 'kg', 'kg')).toBeNull();
  });

  it('exposes all 5 required essential commodity categories', () => {
    expect(HOME_CATEGORY_SHORTCUTS).toHaveLength(5);
    expect(HOME_CATEGORY_SHORTCUTS.map((c) => c.id)).toEqual([
      'food-agriculture',
      'fuel-energy',
      'construction-materials',
      'household-essentials',
      'other-essential-goods',
    ]);
  });
});

describe('Phase 3 dashboard service', () => {
  it('returns an honest unconnected empty payload when no backend API URL is configured', async () => {
    const result = await fetchHomeDashboard('western-area-urban', { apiBaseUrl: '' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.districtCode).toBe('western-area-urban');
    expect(result.data.coverage.isBackendConnected).toBe(false);
    expect(result.data.coverage.totalDistricts).toBe(DISTRICTS.length);
    expect(result.data.overview.commoditiesMonitored).toBeNull();
    expect(result.data.latestMarketPrices).toEqual([]);
    expect(result.data.officialAnnouncements).toEqual([]);
    expect(result.data.priceMovements).toEqual([]);
  });

  it('returns server_error when backend responds with non-2xx status', async () => {
    const mockFetch = jest.fn(async () => ({
      ok: false,
      status: 503,
    })) as unknown as typeof fetch;

    const result = await fetchHomeDashboard('bo', {
      apiBaseUrl: 'https://api.example.sl',
      fetchImpl: mockFetch,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('server_error');
  });

  it('returns network error when fetch throws', async () => {
    const mockFetch = jest.fn(async () => {
      throw new Error('Network request failed');
    }) as unknown as typeof fetch;

    const result = await fetchHomeDashboard(null, {
      apiBaseUrl: 'https://api.example.sl',
      fetchImpl: mockFetch,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('network');
  });

  it('parses valid backend payload and marks backend connected', async () => {
    const payload = createUnconnectedDashboardData('kenema');
    payload.overview.commoditiesMonitored = 12;

    const mockFetch = jest.fn(async () => ({
      ok: true,
      json: async () => payload,
    })) as unknown as typeof fetch;

    const result = await fetchHomeDashboard('kenema', {
      apiBaseUrl: 'https://api.example.sl/',
      fetchImpl: mockFetch,
    });
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.example.sl/api/v1/dashboard/home?district=kenema',
      expect.any(Object),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.coverage.isBackendConnected).toBe(true);
    expect(result.data.overview.commoditiesMonitored).toBe(12);
  });
});
