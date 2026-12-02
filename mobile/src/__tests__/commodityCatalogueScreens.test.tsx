import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  CATALOGUE_CATEGORIES,
  createRegistryCatalogueItems,
  getCategoryById,
} from '@/data/commodityCatalogue';
import {
  CommodityCatalogueView,
  CommodityCatalogueViewProps,
} from '@/features/commodities/components/CommodityCatalogueView';
import {
  CommodityDetailView,
  CommodityDetailViewProps,
} from '@/features/commodities/components/CommodityDetailView';
import { DEFAULT_CATALOGUE_FILTERS } from '@/services/commodities/commodityFilter';
import { ThemeProvider } from '@/theme';
import { CommodityDetailRecord } from '@/types/commodities';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

jest.mock('@expo/vector-icons', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLib = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  };
});

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderCatalogue(overrides: Partial<CommodityCatalogueViewProps> = {}) {
  const registryItems = createRegistryCatalogueItems();
  const props: CommodityCatalogueViewProps = {
    status: 'ready',
    errorMessage: null,
    categories: CATALOGUE_CATEGORIES,
    allItemsCount: registryItems.length,
    items: registryItems.slice(0, 3),
    categoryCounts: { 'rice-staples': 3 },
    meta: {
      source: 'registry',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
    filters: DEFAULT_CATALOGUE_FILTERS,
    activeFilterCount: 0,
    priceSortSkippedDueToUnits: false,
    isRefreshing: false,
    onChangeQuery: jest.fn(),
    onSelectCategory: jest.fn(),
    onChangeOnlyVerified: jest.fn(),
    onChangeOnlyWithPriceData: jest.fn(),
    onChangeDistrictCode: jest.fn(),
    onChangeSortBy: jest.fn(),
    onClearAllFilters: jest.fn(),
    onSelectCommodity: jest.fn(),
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <CommodityCatalogueView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

  return { ...utils, props };
}

async function renderDetail(overrides: Partial<CommodityDetailViewProps> = {}) {
  const items = createRegistryCatalogueItems();
  const rice = items.find((i) => i.commodity.id === 'local-parboiled-rice')!;
  const garri = items.find((i) => i.commodity.id === 'garri')!;

  const defaultRecord: CommodityDetailRecord = {
    commodity: rice.commodity,
    category: getCategoryById(rice.commodity.categoryId),
    latestVerifiedObservation: null,
    observations: [],
    historicalObservations: [],
    relatedCommodities: [garri],
  };

  const props: CommodityDetailViewProps = {
    status: 'ready',
    record: defaultRecord,
    errorMessage: null,
    onBack: jest.fn(),
    onRetry: jest.fn(),
    onSelectRelated: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <CommodityDetailView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

  return { ...utils, props };
}

describe('Phase 4 CommodityCatalogueView', () => {
  it('renders loading and error states cleanly', async () => {
    const loading = await renderCatalogue({ status: 'loading' });
    expect(loading.getByText('Loading essential commodities...')).toBeTruthy();

    const onRetry = jest.fn();
    const errored = await renderCatalogue({
      status: 'error',
      errorMessage: 'Catalogue server unreachable.',
      onRetry,
    });
    expect(errored.getByText('Unable to Load Commodity Catalogue')).toBeTruthy();
    await fireEvent.press(errored.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders catalogue items with honest no-price-data states and navigates on tap', async () => {
    const { getByText, getByTestId, props } = await renderCatalogue();

    expect(getByText('Essential Commodities')).toBeTruthy();
    expect(getByText('Local Parboiled Rice')).toBeTruthy();
    expect(getByTestId('catalogue-registry-banner')).toBeTruthy();

    await fireEvent.changeText(getByTestId('catalogue-search-input'), 'garri');
    expect(props.onChangeQuery).toHaveBeenCalledWith('garri');

    await fireEvent.press(getByTestId('category-chip-fuel-energy'));
    expect(props.onSelectCategory).toHaveBeenCalledWith('fuel-energy');

    await fireEvent.press(getByTestId('commodity-card-local-parboiled-rice'));
    expect(props.onSelectCommodity).toHaveBeenCalledWith('local-parboiled-rice');
  });

  it('shows offline cache notice and no-results state with clear filters action', async () => {
    const onClearAllFilters = jest.fn();
    const { getByText, getByTestId } = await renderCatalogue({
      items: [],
      filters: { ...DEFAULT_CATALOGUE_FILTERS, query: 'unknown-xyz' },
      meta: {
        source: 'cache',
        isCached: true,
        isBackendConnected: false,
        lastUpdatedAt: '2026-11-28T09:00:00Z',
      },
      onClearAllFilters,
    });

    expect(getByTestId('catalogue-cache-banner')).toBeTruthy();
    expect(getByText('No Matching Commodities Found')).toBeTruthy();
    await fireEvent.press(getByText('Clear All Filters'));
    expect(onClearAllFilters).toHaveBeenCalledTimes(1);
  });
});

describe('Phase 4 CommodityDetailView', () => {
  it('renders no-price-data state, disclaimer, and related commodity navigation', async () => {
    const { getByText, getByTestId, props } = await renderDetail();

    expect(getByText('Price information not available yet.')).toBeTruthy();
    expect(getByText('Insufficient Market Comparison Data')).toBeTruthy();
    expect(getByText('Historical Observations Not Yet Available')).toBeTruthy();
    expect(
      getByText('Market prices may vary by location, product quality, quantity and date of observation.'),
    ).toBeTruthy();

    await fireEvent.press(getByTestId('history-tab-monthly'));
    await fireEvent.press(getByTestId('related-commodity-garri'));
    expect(props.onSelectRelated).toHaveBeenCalledWith('garri');
  });

  it('displays verified market observation and excludes incompatible units in market comparison', async () => {
    const items = createRegistryCatalogueItems();
    const rice = items.find((i) => i.commodity.id === 'local-parboiled-rice')!;

    const verifiedObs = {
      id: 'obs-1',
      commodityId: rice.commodity.id,
      price: 45,
      currencyCode: 'SLE',
      unit: '1 kg',
      specification: rice.commodity.specification,
      marketName: 'Big Market',
      districtCode: 'western-area-urban',
      districtName: 'Western Area Urban',
      observedAt: '2026-11-28T10:00:00Z',
      source: 'Field Enumerator',
      verificationStatus: 'VERIFIED' as const,
    };

    const incompatibleObs = {
      id: 'obs-2',
      commodityId: rice.commodity.id,
      price: 1850,
      currencyCode: 'SLE',
      unit: '50 kg bag',
      specification: rice.commodity.specification,
      marketName: 'Bo Central Market',
      districtCode: 'bo',
      districtName: 'Bo',
      observedAt: '2026-11-28T11:00:00Z',
      source: 'Citizen Report',
      verificationStatus: 'UNVERIFIED' as const,
    };

    const { getByText, getByTestId, queryByText } = await renderDetail({
      record: {
        commodity: rice.commodity,
        category: getCategoryById(rice.commodity.categoryId),
        latestVerifiedObservation: verifiedObs,
        observations: [verifiedObs, incompatibleObs],
        historicalObservations: [
          {
            id: 'hist-1',
            commodityId: rice.commodity.id,
            date: '2026-11-21T00:00:00Z',
            price: 43,
            currencyCode: 'SLE',
            unit: '1 kg',
            marketName: 'Big Market',
            source: 'Field Enumerator',
            granularity: 'weekly',
          },
        ],
        relatedCommodities: [],
      },
    });

    expect(getByTestId('detail-current-price').props.children).toBe('NLe 45.00');
    expect(getByText('Verified Market Price')).toBeTruthy();
    expect(queryByText('Bo Central Market')).toBeNull();
    expect(
      getByText(/Some observations with different units or specifications were excluded/),
    ).toBeTruthy();
  });
});
