import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import {
  PriceIntelligenceView,
  PriceIntelligenceViewProps,
} from '@/features/intelligence/components/PriceIntelligenceView';
import {
  buildDataTransparencySummary,
  buildDistrictComparison,
  buildMarketComparison,
  computePriceStatistics,
  generateTrendInsights,
} from '@/services/intelligence/priceAnalytics';
import { ThemeProvider } from '@/theme';
import { PriceObservationRecord } from '@/types/intelligence';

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

jest.mock('react-native-svg', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactLib = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  const Stub = ({ children }: { children?: React.ReactNode }) =>
    ReactLib.createElement(View, null, children);
  return {
    __esModule: true,
    default: Stub,
    Svg: Stub,
    Circle: Stub,
    Line: Stub,
    Path: Stub,
  };
});

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const RICE = CATALOGUE_COMMODITIES.find((c) => c.id === 'local-parboiled-rice')!;

async function renderView(overrides: Partial<PriceIntelligenceViewProps> = {}) {
  const emptyStats = computePriceStatistics([], 0, RICE.unitOfMeasure, RICE.specification);
  const emptyMarkets = { entries: [], excludedIncompatibleCount: 0, hasMixedObservationDates: false };

  const props: PriceIntelligenceViewProps = {
    selectedCommodity: RICE,
    selectedCategoryName: 'Rice and Staple Foods',
    districtId: null,
    marketId: null,
    period: '30d',
    customRange: { startDate: '', endDate: '' },
    customDateError: null,
    verifiedOnly: true,
    marketSort: 'lowest',
    status: 'ready',
    errorMessage: null,
    isRefreshing: false,
    meta: {
      source: 'unconnected',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
    comparableObservations: [],
    availableMarkets: [],
    statistics: emptyStats,
    marketComparison: emptyMarkets,
    districtComparison: [],
    insights: generateTrendInsights(emptyStats, emptyMarkets, [], 'Last 30 days'),
    transparency: buildDataTransparencySummary([], 'Last 30 days', null),
    periodLabel: 'Last 30 days',
    onBack: jest.fn(),
    onSelectCommodity: jest.fn(),
    onSelectDistrict: jest.fn(),
    onSelectMarket: jest.fn(),
    onSelectPeriod: jest.fn(),
    onChangeCustomRange: jest.fn(),
    onToggleVerifiedOnly: jest.fn(),
    onChangeMarketSort: jest.fn(),
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    onShareSummary: jest.fn(),
    onExportCsv: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <PriceIntelligenceView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

  return { ...utils, props };
}

describe('Phase 5 PriceIntelligenceView', () => {
  it('renders loading and error chart states cleanly', async () => {
    const loading = await renderView({ status: 'loading' });
    expect(loading.getByText('Loading historical observations...')).toBeTruthy();

    const onRetry = jest.fn();
    const errored = await renderView({
      status: 'error',
      errorMessage: 'History service unreachable.',
      onRetry,
    });
    expect(errored.getByText('Unable to Render Historical Chart')).toBeTruthy();
    await fireEvent.press(errored.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders honest empty states when no historical observations exist', async () => {
    const { getByText, getByTestId, props } = await renderView();

    expect(getByText('Price Intelligence')).toBeTruthy();
    expect(getByText('No Historical Observations Available')).toBeTruthy();
    expect(getByText('Insufficient Data')).toBeTruthy();
    expect(getByText('No Comparable Market Records Yet')).toBeTruthy();
    expect(getByText('No District-Level Averages Available')).toBeTruthy();

    await fireEvent.press(getByTestId('period-option-6m'));
    expect(props.onSelectPeriod).toHaveBeenCalledWith('6m');
  });

  it('renders chart, statistics, market/district comparisons, cache banner and share/export actions', async () => {
    const observations: PriceObservationRecord[] = [
      {
        id: 'obs-1',
        commodityId: RICE.id,
        specification: RICE.specification,
        price: 42,
        currencyCode: 'SLE',
        unit: RICE.unitOfMeasure,
        marketId: 'mkt-bo',
        marketName: 'Bo Central Market',
        districtId: 'bo',
        districtName: 'Bo',
        observationDate: '2026-11-15T00:00:00Z',
        collectionDate: '2026-11-15T00:00:00Z',
        source: 'Field Enumerator',
        verificationStatus: 'VERIFIED',
        verificationDate: '2026-11-15T02:00:00Z',
      },
      {
        id: 'obs-2',
        commodityId: RICE.id,
        specification: RICE.specification,
        price: 46,
        currencyCode: 'SLE',
        unit: RICE.unitOfMeasure,
        marketId: 'mkt-big',
        marketName: 'Big Market',
        districtId: 'western-area-urban',
        districtName: 'Western Area Urban',
        observationDate: '2026-11-28T00:00:00Z',
        collectionDate: '2026-11-28T00:00:00Z',
        source: 'Field Enumerator',
        verificationStatus: 'VERIFIED',
        verificationDate: '2026-11-28T02:00:00Z',
      },
    ];

    const stats = computePriceStatistics(observations, 0, RICE.unitOfMeasure, RICE.specification);
    const marketComp = buildMarketComparison(observations, RICE.unitOfMeasure, RICE.specification);
    const districtComp = buildDistrictComparison(observations);

    const { getByText, getByTestId, props } = await renderView({
      comparableObservations: observations,
      statistics: stats,
      marketComparison: marketComp,
      districtComparison: districtComp,
      insights: generateTrendInsights(stats, marketComp, districtComp, 'Last 30 days'),
      transparency: buildDataTransparencySummary(observations, 'Last 30 days', '2026-11-28T02:00:00Z'),
      meta: {
        source: 'cache',
        isCached: true,
        isBackendConnected: false,
        lastUpdatedAt: '2026-11-28T02:00:00Z',
      },
    });

    expect(getByTestId('intelligence-cache-banner')).toBeTruthy();
    expect(getByTestId('historical-price-chart-svg')).toBeTruthy();
    expect(getByText('Increasing')).toBeTruthy();
    expect(getByTestId('stat-average').props.children).toBe('NLe 44.00');
    expect(getByTestId('stat-median').props.children).toBe('NLe 44.00');
    expect(getByText('Bo Central Market')).toBeTruthy();

    await fireEvent.press(getByTestId('market-sort-highest'));
    expect(props.onChangeMarketSort).toHaveBeenCalledWith('highest');

    await fireEvent.press(getByTestId('intelligence-share-summary'));
    expect(props.onShareSummary).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('intelligence-export-csv'));
    expect(props.onExportCsv).toHaveBeenCalledTimes(1);
  });
});
