import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CATALOGUE_CATEGORIES,
  createRegistryCatalogueItems,
} from '@/data/commodityCatalogue';
import {
  canCompareObservations,
  DEFAULT_CATALOGUE_FILTERS,
  filterAndSortCommodities,
} from '@/services/commodities/commodityFilter';
import {
  CATALOGUE_CACHE_KEY,
  createRegistryPayload,
  fetchCommodityCatalogue,
  fetchCommodityDetail,
  writeCachedCatalogue,
} from '@/services/commodities/commodityService';
import { CommodityCatalogueItem } from '@/types/commodities';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

function withVerifiedPrice(
  item: CommodityCatalogueItem,
  price: number,
  unit: string,
  observedAt = '2026-11-28T10:00:00Z',
  districtCode = 'western-area-urban',
): CommodityCatalogueItem {
  const obs = {
    id: `obs-${item.commodity.id}`,
    commodityId: item.commodity.id,
    price,
    currencyCode: 'SLE',
    unit,
    specification: item.commodity.specification,
    marketName: 'Big Market',
    districtCode,
    districtName: 'Western Area Urban',
    observedAt,
    source: 'Field Enumerator',
    verificationStatus: 'VERIFIED' as const,
  };
  return {
    ...item,
    latestVerifiedObservation: obs,
    latestObservation: obs,
    districtsCovered: [districtCode],
    hasPriceData: true,
  };
}

describe('Phase 4 commodity catalogue filtering, sorting & compatibility', () => {
  const registryItems = createRegistryCatalogueItems();

  it('defines all 12 categories and contains zero fabricated prices in the registry', () => {
    expect(CATALOGUE_CATEGORIES).toHaveLength(12);
    expect(registryItems.length).toBeGreaterThanOrEqual(20);
    registryItems.forEach((item) => {
      expect(item.latestVerifiedObservation).toBeNull();
      expect(item.latestObservation).toBeNull();
      expect(item.hasPriceData).toBe(false);
    });
  });

  it('searches case-insensitively across name, alternative/Krio names, category and description', () => {
    const byAlt = filterAndSortCommodities(registryItems, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      query: 'BONGA',
    });
    expect(byAlt.results.map((r) => r.commodity.id)).toContain('smoked-bonga-fish');

    const byKrio = filterAndSortCommodities(registryItems, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      query: 'yabas',
    });
    expect(byKrio.results.map((r) => r.commodity.id)).toContain('onions');

    const byCategory = filterAndSortCommodities(registryItems, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      query: 'Construction Materials',
    });
    expect(byCategory.results.length).toBeGreaterThanOrEqual(3);
  });

  it('filters by category, verified status, price availability and district', () => {
    const fuelOnly = filterAndSortCommodities(registryItems, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      categoryId: 'fuel-energy',
    });
    expect(fuelOnly.results.length).toBe(3);
    fuelOnly.results.forEach((r) => expect(r.commodity.categoryId).toBe('fuel-energy'));

    const enriched = registryItems.map((item) =>
      item.commodity.id === 'petrol-pms'
        ? withVerifiedPrice(item, 30, '1 litre', '2026-11-28T10:00:00Z', 'bo')
        : item,
    );

    const verifiedBo = filterAndSortCommodities(enriched, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      onlyVerified: true,
      districtCode: 'bo',
    });
    expect(verifiedBo.results.map((r) => r.commodity.id)).toEqual(['petrol-pms']);
  });

  it('sorts alphabetically and by price ONLY when measurement units are compatible', () => {
    const rice = registryItems.find((i) => i.commodity.id === 'local-parboiled-rice')!;
    const garri = registryItems.find((i) => i.commodity.id === 'garri')!;
    const cement = registryItems.find((i) => i.commodity.id === 'portland-cement-50kg')!;

    // Compatible units (both 1 kg) -> price-high works
    const compatible = [
      withVerifiedPrice(rice, 45, '1 kg'),
      withVerifiedPrice(garri, 28, '1 kg'),
    ];
    const high = filterAndSortCommodities(compatible, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      sortBy: 'price-high',
    });
    expect(high.priceSortSkippedDueToUnits).toBe(false);
    expect(high.results.map((r) => r.commodity.id)).toEqual(['local-parboiled-rice', 'garri']);

    const low = filterAndSortCommodities(compatible, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      sortBy: 'price-low',
    });
    expect(low.results.map((r) => r.commodity.id)).toEqual(['garri', 'local-parboiled-rice']);

    // Incompatible units (1 kg vs 50 kg bag) -> price sort safely refused
    const incompatible = [
      withVerifiedPrice(rice, 45, '1 kg'),
      withVerifiedPrice(cement, 240, '50 kg bag'),
    ];
    const skipped = filterAndSortCommodities(incompatible, CATALOGUE_CATEGORIES, {
      ...DEFAULT_CATALOGUE_FILTERS,
      sortBy: 'price-high',
    });
    expect(skipped.priceSortSkippedDueToUnits).toBe(true);
    expect(skipped.results.map((r) => r.commodity.id)).toEqual([
      'local-parboiled-rice',
      'portland-cement-50kg',
    ]);
  });

  it('validates market observation comparability strictly on unit and specification', () => {
    expect(
      canCompareObservations(
        { unit: '1 kg', specification: 'Standard milled local parboiled grain' },
        { unit: '1 KG', specification: 'standard milled local parboiled grain' },
      ),
    ).toBe(true);

    expect(
      canCompareObservations(
        { unit: '1 kg', specification: 'Local rice' },
        { unit: '50 kg bag', specification: 'Local rice' },
      ),
    ).toBe(false);

    expect(
      canCompareObservations(
        { unit: '1 kg', specification: 'Local parboiled rice' },
        { unit: '1 kg', specification: 'Imported white rice' },
      ),
    ).toBe(false);
  });
});

describe('Phase 4 commodity service & offline caching', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns the registry with no fabricated prices when backend is unconfigured', async () => {
    const result = await fetchCommodityCatalogue({ apiBaseUrl: '' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.meta.source).toBe('registry');
    expect(result.data.meta.isBackendConnected).toBe(false);
    expect(result.data.categories).toHaveLength(12);
  });

  it('serves cached catalogue with isCached=true when network fails', async () => {
    const payload = createRegistryPayload();
    payload.meta.lastUpdatedAt = '2026-11-28T09:00:00Z';
    await writeCachedCatalogue(payload);
    expect(await AsyncStorage.getItem(CATALOGUE_CACHE_KEY)).toBeTruthy();

    const failingFetch = jest.fn(async () => {
      throw new Error('Offline');
    }) as unknown as typeof fetch;

    const result = await fetchCommodityCatalogue({
      apiBaseUrl: 'https://api.example.sl',
      fetchImpl: failingFetch,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.meta.isCached).toBe(true);
    expect(result.data.meta.source).toBe('cache');
    expect(result.data.meta.lastUpdatedAt).toBe('2026-11-28T09:00:00Z');
  });

  it('loads commodity detail and related commodities from the same category', async () => {
    const detail = await fetchCommodityDetail('local-parboiled-rice', { apiBaseUrl: '' });
    expect(detail.ok).toBe(true);
    if (!detail.ok) return;
    expect(detail.data.commodity.id).toBe('local-parboiled-rice');
    expect(detail.data.latestVerifiedObservation).toBeNull();
    expect(detail.data.relatedCommodities.length).toBeGreaterThan(0);
    detail.data.relatedCommodities.forEach((rel) =>
      expect(rel.commodity.categoryId).toBe('rice-staples'),
    );

    const missing = await fetchCommodityDetail('non-existent-item', { apiBaseUrl: '' });
    expect(missing.ok).toBe(false);
    if (missing.ok) return;
    expect(missing.code).toBe('not_found');
  });
});
