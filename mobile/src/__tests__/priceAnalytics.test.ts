import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  buildDistrictComparison,
  buildHistoricalCsv,
  buildMarketComparison,
  calculateMedian,
  calculatePercentageChange,
  computePriceStatistics,
  filterObservations,
  generateTrendInsights,
  validateCustomDateRange,
} from '@/services/intelligence/priceAnalytics';
import {
  fetchPriceHistory,
  writeCachedIntelligence,
} from '@/services/intelligence/priceIntelligenceService';
import { PriceObservationRecord } from '@/types/intelligence';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

function makeObs(overrides: Partial<PriceObservationRecord> = {}): PriceObservationRecord {
  return {
    id: 'obs-1',
    commodityId: 'local-parboiled-rice',
    specification: 'Standard milled local parboiled grain',
    price: 45,
    currencyCode: 'SLE',
    unit: '1 kg',
    marketId: 'mkt-big',
    marketName: 'Big Market',
    districtId: 'western-area-urban',
    districtName: 'Western Area Urban',
    observationDate: '2026-11-25T10:00:00Z',
    collectionDate: '2026-11-25T10:00:00Z',
    source: 'Field Enumerator',
    verificationStatus: 'VERIFIED',
    verificationDate: '2026-11-25T12:00:00Z',
    ...overrides,
  };
}

describe('Phase 5 statistical methods & analytics engine', () => {
  it('validates custom date ranges accurately', () => {
    expect(validateCustomDateRange({ startDate: '2026-01-01', endDate: '2026-06-01' })).toBeNull();
    expect(
      validateCustomDateRange({ startDate: '2026-06-01', endDate: '2026-01-01' }),
    ).toMatch(/on or before/i);
    expect(validateCustomDateRange({ startDate: 'bad', endDate: '2026-01-01' })).toMatch(
      /YYYY-MM-DD/i,
    );
  });

  it('filters by date range, verification status, and unit/specification compatibility', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    const records: PriceObservationRecord[] = [
      makeObs({ id: 'old', observationDate: '2026-09-01T00:00:00Z', price: 40 }),
      makeObs({ id: 'recent-1', observationDate: '2026-11-20T00:00:00Z', price: 44 }),
      makeObs({ id: 'recent-2', observationDate: '2026-11-28T00:00:00Z', price: 48 }),
      makeObs({
        id: 'unverified',
        observationDate: '2026-11-29T00:00:00Z',
        price: 55,
        verificationStatus: 'UNVERIFIED',
      }),
      makeObs({
        id: 'wrong-unit',
        observationDate: '2026-11-29T00:00:00Z',
        price: 1800,
        unit: '50 kg bag',
      }),
    ];

    const filtered = filterObservations(records, {
      referenceUnit: '1 kg',
      referenceSpecification: 'Standard milled local parboiled grain',
      verifiedOnly: true,
      period: '30d',
      now,
    });

    expect(filtered.dateError).toBeNull();
    expect(filtered.comparable.map((r) => r.id)).toEqual(['recent-1', 'recent-2']);
    expect(filtered.excludedCount).toBe(2); // unverified + wrong-unit
  });

  it('computes min, max, average, odd/even median, absolute and percentage change accurately', () => {
    expect(calculateMedian([10, 20, 30])).toBe(20);
    expect(calculateMedian([10, 20, 30, 40])).toBe(25);
    expect(calculateMedian([])).toBeNull();

    expect(calculatePercentageChange(40, 44)).toBe(10);
    expect(calculatePercentageChange(50, 45)).toBe(-10);
    // Zero previous price handled safely
    expect(calculatePercentageChange(0, 45)).toBeNull();
    expect(calculatePercentageChange(-5, 45)).toBeNull();

    const obs = [
      makeObs({ id: '1', observationDate: '2026-11-10T00:00:00Z', price: 40 }),
      makeObs({ id: '2', observationDate: '2026-11-15T00:00:00Z', price: 42 }),
      makeObs({ id: '3', observationDate: '2026-11-20T00:00:00Z', price: 50 }),
      makeObs({ id: '4', observationDate: '2026-11-25T00:00:00Z', price: 54 }),
    ];

    const stats = computePriceStatistics(obs, 0, '1 kg', 'Standard milled local parboiled grain');
    expect(stats.min).toBe(40);
    expect(stats.max).toBe(54);
    expect(stats.average).toBe(46.5);
    expect(stats.median).toBe(46);
    expect(stats.latest).toBe(54);
    expect(stats.previousComparable).toBe(50);
    expect(stats.absoluteChange).toBe(4);
    expect(stats.percentageChange).toBe(8);
    expect(stats.observationCount).toBe(4);
    expect(stats.classification).toBe('INCREASING');
  });

  it('classifies missing or single observation as INSUFFICIENT_DATA, never STABLE', () => {
    const empty = computePriceStatistics([], 0, '1 kg', 'spec');
    expect(empty.classification).toBe('INSUFFICIENT_DATA');
    expect(empty.average).toBeNull();

    const single = computePriceStatistics([makeObs({ price: 45 })], 0, '1 kg', 'spec');
    expect(single.classification).toBe('INSUFFICIENT_DATA');
    expect(single.percentageChange).toBeNull();

    const stable = computePriceStatistics(
      [
        makeObs({ id: '1', observationDate: '2026-11-20T00:00:00Z', price: 100 }),
        makeObs({ id: '2', observationDate: '2026-11-25T00:00:00Z', price: 100.5 }),
      ],
      0,
      '1 kg',
      'spec',
    );
    expect(stable.classification).toBe('STABLE');
  });

  it('builds market comparison with sorting, incompatible exclusion, and mixed-date detection', () => {
    const records = [
      makeObs({
        id: 'a',
        marketId: 'mkt-bo',
        marketName: 'Bo Central Market',
        districtId: 'bo',
        districtName: 'Bo',
        price: 42,
        observationDate: '2026-11-20T00:00:00Z',
      }),
      makeObs({
        id: 'b',
        marketId: 'mkt-big',
        marketName: 'Big Market',
        districtId: 'western-area-urban',
        districtName: 'Western Area Urban',
        price: 48,
        observationDate: '2026-11-25T00:00:00Z',
      }),
      makeObs({
        id: 'bad-unit',
        marketId: 'mkt-kenema',
        marketName: 'Kenema Market',
        districtId: 'kenema',
        districtName: 'Kenema',
        price: 1850,
        unit: '50 kg bag',
      }),
    ];

    const lowest = buildMarketComparison(
      records,
      '1 kg',
      'Standard milled local parboiled grain',
      'SLE',
      'lowest',
    );
    expect(lowest.entries.map((e) => e.marketId)).toEqual(['mkt-bo', 'mkt-big']);
    expect(lowest.excludedIncompatibleCount).toBe(1);
    expect(lowest.hasMixedObservationDates).toBe(true);

    const highest = buildMarketComparison(
      records,
      '1 kg',
      'Standard milled local parboiled grain',
      'SLE',
      'highest',
    );
    expect(highest.entries.map((e) => e.marketId)).toEqual(['mkt-big', 'mkt-bo']);
  });

  it('builds district comparison with single-market coverage caveat and generates traceable insights', () => {
    const records = [
      makeObs({ id: '1', districtId: 'bo', districtName: 'Bo', marketId: 'mkt-bo', price: 42 }),
      makeObs({ id: '2', districtId: 'bo', districtName: 'Bo', marketId: 'mkt-bo', price: 46 }),
    ];

    const districts = buildDistrictComparison(records);
    expect(districts).toHaveLength(1);
    expect(districts[0].averagePrice).toBe(44);
    expect(districts[0].marketCount).toBe(1);
    expect(districts[0].coverageNote).toMatch(/1 market only/i);

    const stats = computePriceStatistics(records, 0, '1 kg', 'Standard milled local parboiled grain');
    const marketComp = buildMarketComparison(records, '1 kg', 'Standard milled local parboiled grain');
    const insights = generateTrendInsights(stats, marketComp, districts, 'Last 30 days');
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0].text).toMatch(/increased/i);
  });

  it('exports RFC-4180 CSV with required columns and metadata', () => {
    const csv = buildHistoricalCsv('Local Parboiled Rice', '1 kg', 'Last 30 days', [
      makeObs({ marketName: 'Big Market, Central', price: 45.5 }),
    ]);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Commodity');
    expect(lines[0]).toContain('Verification Status');
    expect(lines[1]).toContain('"Big Market, Central"');
    expect(lines[1]).toContain('45.50');
    expect(lines[1]).toContain('VERIFIED');
  });
});

describe('Phase 5 priceIntelligenceService & offline cache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns unconnected empty payload when backend URL is unset', async () => {
    const result = await fetchPriceHistory(
      { commodityId: 'local-parboiled-rice', period: '30d' },
      { apiBaseUrl: '' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.observations).toEqual([]);
    expect(result.data.meta.source).toBe('unconnected');
    expect(result.data.meta.isBackendConnected).toBe(false);
  });

  it('serves cached observations with isCached=true on network error', async () => {
    await writeCachedIntelligence(
      'local-parboiled-rice',
      '30d',
      null,
      [makeObs()],
      '2026-11-28T08:00:00Z',
    );

    const failingFetch = jest.fn(async () => {
      throw new Error('Offline');
    }) as unknown as typeof fetch;

    const result = await fetchPriceHistory(
      { commodityId: 'local-parboiled-rice', period: '30d' },
      { apiBaseUrl: 'https://api.example.sl', fetchImpl: failingFetch },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.meta.isCached).toBe(true);
    expect(result.data.observations).toHaveLength(1);
  });
});
