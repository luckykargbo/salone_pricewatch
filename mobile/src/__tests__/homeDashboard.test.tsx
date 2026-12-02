import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  HomeDashboardView,
  HomeDashboardViewProps,
} from '@/features/home/components/HomeDashboardView';
import { createUnconnectedDashboardData } from '@/services/dashboard/dashboardService';
import { ThemeProvider } from '@/theme';
import { HomeDashboardData } from '@/types/dashboard';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
  multiRemove: jest.fn(async () => undefined),
}));

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  };
});

jest.mock('react-native-svg', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const Stub = ({ children }: { children?: React.ReactNode }) =>
    ReactLib.createElement(View, null, children);
  return {
    __esModule: true,
    default: Stub,
    Svg: Stub,
    Circle: Stub,
    Defs: Stub,
    LinearGradient: Stub,
    Path: Stub,
    Rect: Stub,
    Stop: Stub,
  };
});

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderDashboard(overrides: Partial<HomeDashboardViewProps> = {}) {
  const props: HomeDashboardViewProps = {
    isAuthenticated: false,
    firstName: null,
    selectedDistrictCode: null,
    selectedDistrictName: null,
    onSelectDistrict: jest.fn(),
    status: 'ready',
    data: createUnconnectedDashboardData(null),
    errorMessage: null,
    isRefreshing: false,
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    onPressNotifications: jest.fn(),
    onSelectCategory: jest.fn(),
    onViewAllPrices: jest.fn(),
    onViewAllAnnouncements: jest.fn(),
    onSelectAnnouncement: jest.fn(),
    onViewAllAlerts: jest.fn(),
    now: new Date('2026-06-01T09:00:00'),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <HomeDashboardView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

  return { ...utils, props };
}

describe('Phase 3 HomeDashboardView', () => {
  it('renders loading state when fetching initial data', async () => {
    const { getByText } = await renderDashboard({ status: 'loading', data: null });
    expect(getByText('Loading Salone PriceWatch dashboard...')).toBeTruthy();
  });

  it('renders error state and triggers retry callback', async () => {
    const onRetry = jest.fn();
    const { getByText } = await renderDashboard({
      status: 'error',
      data: null,
      errorMessage: 'Server temporarily unavailable.',
      onRetry,
    });

    expect(getByText('Unable to Load Dashboard')).toBeTruthy();
    expect(getByText('Server temporarily unavailable.')).toBeTruthy();
    await fireEvent.press(getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders offline state clearly', async () => {
    const { getByText } = await renderDashboard({
      status: 'offline',
      data: null,
      errorMessage: 'No internet connection detected.',
    });

    expect(getByText('You Are Offline')).toBeTruthy();
    expect(getByText('No internet connection detected.')).toBeTruthy();
  });

  it('renders guest dashboard with honest empty states and no fabricated data', async () => {
    const { getByText, getByTestId } = await renderDashboard();

    expect(getByText('Good morning!')).toBeTruthy();
    expect(getByText('Welcome to Salone PriceWatch')).toBeTruthy();
    expect(getByText('Guest')).toBeTruthy();
    expect(getByText('Coverage: All districts (Sierra Leone)')).toBeTruthy();

    expect(getByTestId('overview-value-commodities-monitored').props.children).toBe('—');
    expect(getByText('Market Prices Not Yet Available')).toBeTruthy();
    expect(getByText('Insufficient historical data')).toBeTruthy();
    expect(getByText('No Official Announcements Yet')).toBeTruthy();
    expect(getByText('No Price Alerts Yet')).toBeTruthy();
    expect(getByText('Data Coverage & Freshness')).toBeTruthy();
  });

  it('renders authenticated citizen header with first name and selected district', async () => {
    const { getByText, queryByText } = await renderDashboard({
      isAuthenticated: true,
      firstName: 'Aminata',
      selectedDistrictCode: 'western-area-urban',
      selectedDistrictName: 'Western Area Urban',
    });

    expect(getByText('Welcome back, Aminata')).toBeTruthy();
    expect(getByText('Your district: Western Area Urban')).toBeTruthy();
    expect(queryByText('Guest')).toBeNull();
  });

  it('allows selecting a Sierra Leone district from the district selector modal', async () => {
    const onSelectDistrict = jest.fn();
    const { getByTestId } = await renderDashboard({ onSelectDistrict });

    await fireEvent.press(getByTestId('district-selector-trigger'));
    await fireEvent.changeText(getByTestId('district-search-input'), 'Bo');
    await fireEvent.press(getByTestId('district-option-bo'));

    expect(onSelectDistrict).toHaveBeenCalledWith('bo');
  });

  it('triggers navigation callbacks for shortcuts, view-all links, and notifications', async () => {
    const { getByTestId, props } = await renderDashboard();

    await fireEvent.press(getByTestId('home-notification-button'));
    expect(props.onPressNotifications).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('category-shortcut-food-agriculture'));
    expect(props.onSelectCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'food-agriculture' }),
    );

    await fireEvent.press(getByTestId('home-view-all-prices'));
    expect(props.onViewAllPrices).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('home-view-all-announcements'));
    expect(props.onViewAllAnnouncements).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('home-view-all-alerts'));
    expect(props.onViewAllAlerts).toHaveBeenCalledTimes(1);
  });

  it('distinguishes verified vs unverified prices and proposed vs effective announcements', async () => {
    const populated: HomeDashboardData = {
      districtCode: 'western-area-urban',
      overview: {
        commoditiesMonitored: 18,
        latestVerifiedObservations: 42,
        risingCount: 5,
        fallingCount: 3,
      },
      latestMarketPrices: [
        {
          id: 'obs-1',
          commodityId: 'rice',
          commodityName: 'Local Rice',
          price: 45,
          currencyCode: 'SLE',
          unit: 'kg',
          marketName: 'Big Market',
          districtCode: 'western-area-urban',
          districtName: 'Western Area Urban',
          observedAt: '2026-11-28T10:00:00Z',
          source: 'Field Enumerator',
          verificationStatus: 'VERIFIED',
          movementPercent: 4.2,
        },
        {
          id: 'obs-2',
          commodityId: 'onions',
          commodityName: 'Onions',
          price: 30,
          currencyCode: 'SLE',
          unit: 'kg',
          marketName: 'Lumley Market',
          districtCode: 'western-area-urban',
          districtName: 'Western Area Urban',
          observedAt: '2026-11-28T11:00:00Z',
          source: 'Citizen Report',
          verificationStatus: 'UNVERIFIED',
          movementPercent: null,
        },
      ],
      priceMovements: [
        {
          id: 'mov-1',
          commodityId: 'rice',
          commodityName: 'Local Rice',
          unit: 'kg',
          previousPrice: 43.2,
          currentPrice: 45,
          currencyCode: 'SLE',
          percentageChange: 4.2,
          comparisonPeriod: 'Last 7 days',
          direction: 'UP',
        },
      ],
      officialAnnouncements: [
        {
          id: 'ann-1',
          title: 'Proposed Fuel Price Adjustment',
          issuingAuthority: 'Petroleum Regulatory Agency',
          announcedAt: '2026-11-27T09:00:00Z',
          status: 'PROPOSED',
          effectiveDate: null,
          summary: null,
          referenceUrl: null,
        },
        {
          id: 'ann-2',
          title: 'Effective Cement Reference Notice',
          issuingAuthority: 'Ministry of Trade and Industry',
          announcedAt: '2026-11-25T09:00:00Z',
          status: 'EFFECTIVE',
          effectiveDate: '2026-11-26T00:00:00Z',
          summary: null,
          referenceUrl: null,
        },
      ],
      importantUpdates: [
        {
          id: 'al-1',
          title: 'Western Area Urban update',
          body: 'New verified market observations recorded.',
          createdAt: '2026-11-28T12:00:00Z',
          category: 'DISTRICT_ALERT',
          unread: true,
        },
      ],
      unreadNotificationsCount: 7,
      coverage: {
        districtsWithObservations: 4,
        totalDistricts: 16,
        lastSuccessfulUpdate: '2026-11-28T12:00:00Z',
        freshnessLabel: 'Updated recently',
        isBackendConnected: true,
      },
    };

    const { getByText, getByTestId } = await renderDashboard({ data: populated });

    expect(getByTestId('home-notification-badge')).toBeTruthy();
    expect(getByText('7')).toBeTruthy();
    expect(getByTestId('overview-value-commodities-monitored').props.children).toBe('18');
    expect(getByText('Verified')).toBeTruthy();
    expect(getByText('Unverified')).toBeTruthy();
    expect(getByText('Proposed (Not Approved)')).toBeTruthy();
    expect(getByText('Effective')).toBeTruthy();
    expect(getByText('4 of 16 districts with verified observations')).toBeTruthy();
  });
});
