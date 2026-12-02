import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PriceForecastsView } from '@/features/forecasts/components/PriceForecastsView';
import { ThemeProvider } from '@/theme';
import { CommodityForecastRecord, FORECAST_MANDATORY_DISCLAIMER } from '@/types/forecasts';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  };
});

jest.mock('react-native-svg', () => {
  const ReactLib = require('react');
  const { View, Text } = require('react-native');
  const SvgMock = ({ children, ...props }: { children?: React.ReactNode }) =>
    ReactLib.createElement(View, props, children);
  const TextMock = ({ children }: { children?: React.ReactNode }) =>
    ReactLib.createElement(Text, null, children);
  return {
    __esModule: true,
    default: SvgMock,
    Svg: SvgMock,
    Path: SvgMock,
    Line: SvgMock,
    Circle: SvgMock,
    Polygon: SvgMock,
    Text: TextMock,
  };
});

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const renderWithProviders = (node: React.ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">{node}</ThemeProvider>
    </SafeAreaProvider>,
  );

const SAMPLE_AVAILABLE_RECORD: CommodityForecastRecord = {
  forecastId: 'fc-test-available',
  commodityId: 'imported-white-rice-50kg',
  commodityName: 'Imported White Rice (50kg Bag)',
  marketId: null,
  marketName: null,
  districtId: null,
  districtName: null,
  granularity: 'commodity',
  horizonDays: 14,
  availabilityStatus: 'FORECAST_AVAILABLE',
  availabilityReason: 'Forecast generated from chronological validation of verified observations.',
  currency: 'SLE',
  measurementUnit: '50 kg bag',
  latestObservedPrice: 1020,
  latestObservedDate: '2026-06-01',
  forecastGeneratedAt: '2026-06-02T08:00:00Z',
  historicalPoints: [
    {
      date: '2026-05-18',
      price: 1000,
      currency: 'SLE',
      unit: '50 kg bag',
      marketName: 'Freetown Central Market',
      verificationStatus: 'VERIFIED',
    },
    {
      date: '2026-05-25',
      price: 1010,
      currency: 'SLE',
      unit: '50 kg bag',
      marketName: 'Freetown Central Market',
      verificationStatus: 'VERIFIED',
    },
    {
      date: '2026-06-01',
      price: 1020,
      currency: 'SLE',
      unit: '50 kg bag',
      marketName: 'Freetown Central Market',
      verificationStatus: 'VERIFIED',
    },
  ],
  forecastPoints: [
    {
      targetDate: '2026-06-08',
      predictedPrice: 1030,
      lowerBound: 1005,
      upperBound: 1055,
      currency: 'SLE',
      unit: '50 kg bag',
    },
    {
      targetDate: '2026-06-15',
      predictedPrice: 1040,
      lowerBound: 1000,
      upperBound: 1080,
      currency: 'SLE',
      unit: '50 kg bag',
    },
  ],
  model: {
    modelId: 'exponential_smoothing-v1',
    modelName: 'Simple Exponential Smoothing (alpha=0.4)',
    modelType: 'EXPONENTIAL_SMOOTHING',
    version: '1.0.0',
    trainingPeriodStart: '2026-01-01',
    trainingPeriodEnd: '2026-06-01',
    trainingDatasetSize: 22,
    metrics: {
      mae: 12.5,
      rmse: 15.2,
      mape: 1.2,
      smape: 1.18,
      validationSampleSize: 6,
    },
    trainedAt: '2026-06-02T08:00:00Z',
    status: 'ACTIVE',
  },
  uncertaintyAvailable: true,
  uncertaintyNote:
    'Prediction intervals reflect historical validation residual spread (95% empirical band) and are not guaranteed minimum or maximum future prices.',
  dataCoverageSummary: '22 verified observations over 151 days across 1 market(s).',
  disclaimer: FORECAST_MANDATORY_DISCLAIMER,
};

const SAMPLE_UNAVAILABLE_RECORD: CommodityForecastRecord = {
  ...SAMPLE_AVAILABLE_RECORD,
  forecastId: null,
  availabilityStatus: 'INSUFFICIENT_HISTORICAL_DATA',
  availabilityReason:
    'Only 0 valid verified observation(s) available; at least 10 observations are required for reliable forecasting.',
  latestObservedPrice: null,
  latestObservedDate: null,
  forecastGeneratedAt: null,
  historicalPoints: [],
  forecastPoints: [],
  model: null,
  uncertaintyAvailable: false,
};

describe('PriceForecastsView (Phase 8)', () => {
  it('renders loading state cleanly', async () => {
    await renderWithProviders(
      <PriceForecastsView
        status="loading"
        commodityId="imported-white-rice-50kg"
        horizonDays={7}
        record={null}
        errorMessage={null}
        onBack={jest.fn()}
        onSelectCommodity={jest.fn()}
        onSelectHorizon={jest.fn()}
        onRetry={jest.fn()}
      />,
    );

    expect(screen.getByText('Price Forecasts')).toBeTruthy();
    expect(screen.getByText('Loading backend price forecast...')).toBeTruthy();
  });

  it('renders error state with retry callback', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(
      <PriceForecastsView
        status="error"
        commodityId="imported-white-rice-50kg"
        horizonDays={7}
        record={null}
        errorMessage="Network timeout"
        onBack={jest.fn()}
        onSelectCommodity={jest.fn()}
        onSelectHorizon={jest.fn()}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('Unable to Load Price Forecast')).toBeTruthy();
    expect(screen.getByText('Network timeout')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders honest insufficient-data state with mandatory disclaimer', async () => {
    await renderWithProviders(
      <PriceForecastsView
        status="ready"
        commodityId="imported-white-rice-50kg"
        horizonDays={7}
        record={SAMPLE_UNAVAILABLE_RECORD}
        errorMessage={null}
        onBack={jest.fn()}
        onSelectCommodity={jest.fn()}
        onSelectHorizon={jest.fn()}
        onRetry={jest.fn()}
      />,
    );

    expect(screen.getAllByText('Forecast Unavailable').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(FORECAST_MANDATORY_DISCLAIMER)).toBeTruthy();
    expect(screen.queryByTestId('forecast-chart-container')).toBeNull();
  });

  it('renders forecast chart, observed vs predicted legend, uncertainty range, and horizon selection', async () => {
    const onSelectHorizon = jest.fn();
    await renderWithProviders(
      <PriceForecastsView
        status="ready"
        commodityId="imported-white-rice-50kg"
        horizonDays={14}
        record={SAMPLE_AVAILABLE_RECORD}
        errorMessage={null}
        onBack={jest.fn()}
        onSelectCommodity={jest.fn()}
        onSelectHorizon={onSelectHorizon}
        onRetry={jest.fn()}
      />,
    );

    expect(screen.getByTestId('forecast-chart-container')).toBeTruthy();
    expect(screen.getByText('Observed Market Price')).toBeTruthy();
    expect(screen.getByText('Statistical Forecast')).toBeTruthy();
    expect(screen.getByText('95% Uncertainty Range')).toBeTruthy();
    expect(screen.getByText('Forecast Start')).toBeTruthy();
    expect(screen.getByText(FORECAST_MANDATORY_DISCLAIMER)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('forecast-horizon-30'));
    expect(onSelectHorizon).toHaveBeenCalledWith(30);
  });
});
