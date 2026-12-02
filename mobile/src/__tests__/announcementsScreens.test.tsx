import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ANNOUNCEMENT_CATEGORIES } from '@/data/announcementCategories';
import {
  AnnouncementDetailView,
  AnnouncementDetailViewProps,
} from '@/features/announcements/components/AnnouncementDetailView';
import {
  AnnouncementsCentreView,
  AnnouncementsCentreViewProps,
} from '@/features/announcements/components/AnnouncementsCentreView';
import { DEFAULT_ANNOUNCEMENT_FILTERS } from '@/services/announcements/announcementUtils';
import { ThemeProvider } from '@/theme';
import { GovernmentAnnouncement } from '@/types/announcements';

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

const SAMPLE_PROPOSED: GovernmentAnnouncement = {
  id: 'ann-prop',
  title: 'Proposed Cement Reference Revision',
  slug: 'proposed-cement-reference',
  summary: 'Draft proposal under consultation.',
  isExplanatorySummary: true,
  fullContent: 'Draft consultation notice for stakeholder review.',
  issuingAuthority: {
    id: 'mti',
    name: 'Ministry of Trade and Industry',
    shortName: 'MTI',
    websiteUrl: null,
    isVerifiedAuthority: true,
  },
  categoryId: 'commodity-price-decisions',
  referenceNumber: 'MTI/2026/022',
  publicationDate: '2026-11-25T09:00:00Z',
  approvalDate: null,
  effectiveDate: null,
  expiryDate: null,
  withdrawalDate: null,
  status: 'PROPOSED',
  commodities: [
    {
      commodityId: 'portland-cement-50kg',
      commodityName: 'Portland Cement (50kg Bag)',
      specification: '50kg bag',
      price: 230,
      currencyCode: 'SLE',
      unit: '50 kg bag',
      applicableLocation: 'Western Area',
      effectiveDate: null,
    },
  ],
  geographicScope: {
    scopeType: 'DISTRICTS',
    label: 'Selected Districts',
    areas: ['Western Area Urban', 'Western Area Rural'],
  },
  source: {
    sourceTitle: null,
    issuingAuthorityName: 'Ministry of Trade and Industry',
    sourceUrl: null,
    sourceDocumentUrl: null,
    sourceDocumentRef: null,
    publicationDate: '2026-11-25T09:00:00Z',
    verificationStatus: 'SOURCE_UNAVAILABLE',
    verificationMethod: null,
    verifiedBy: null,
    verifiedAt: null,
  },
  statusHistory: [
    {
      id: 'h-1',
      status: 'PROPOSED',
      date: '2026-11-25T09:00:00Z',
      note: 'Initial proposal published.',
      sourceRef: 'MTI/2026/022',
      versionNumber: 1,
    },
  ],
  isFeatured: false,
  createdAt: '2026-11-25T09:00:00Z',
  updatedAt: '2026-11-25T09:00:00Z',
};

async function renderCentre(overrides: Partial<AnnouncementsCentreViewProps> = {}) {
  const props: AnnouncementsCentreViewProps = {
    status: 'ready',
    errorMessage: null,
    categories: ANNOUNCEMENT_CATEGORIES,
    featuredAnnouncement: null,
    announcements: [],
    meta: {
      source: 'unconnected',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
    filters: DEFAULT_ANNOUNCEMENT_FILTERS,
    activeFilterCount: 0,
    isRefreshing: false,
    onChangeQuery: jest.fn(),
    onChangeStatusFilter: jest.fn(),
    onSelectCategory: jest.fn(),
    onChangeAuthorityName: jest.fn(),
    onChangeCommodityQuery: jest.fn(),
    onChangePublishedAfter: jest.fn(),
    onChangeEffectiveAfter: jest.fn(),
    onClearAllFilters: jest.fn(),
    onSelectAnnouncement: jest.fn(),
    onChooseMyAlerts: jest.fn(),
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <AnnouncementsCentreView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { ...utils, props };
}

async function renderDetail(overrides: Partial<AnnouncementDetailViewProps> = {}) {
  const props: AnnouncementDetailViewProps = {
    status: 'ready',
    announcement: SAMPLE_PROPOSED,
    errorMessage: null,
    onBack: jest.fn(),
    onRetry: jest.fn(),
    onShare: jest.fn(),
    onOpenSourceUrl: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <AnnouncementDetailView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { ...utils, props };
}

describe('Phase 6 AnnouncementsCentreView', () => {
  it('renders loading, error with retry, and exact empty state', async () => {
    const loading = await renderCentre({ status: 'loading' });
    expect(loading.getByText('Loading official announcements...')).toBeTruthy();

    const onRetry = jest.fn();
    const errored = await renderCentre({
      status: 'error',
      errorMessage: 'Announcements service offline.',
      onRetry,
    });
    expect(errored.getByText('Unable to Load Announcements')).toBeTruthy();
    await fireEvent.press(errored.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    const empty = await renderCentre();
    expect(empty.getByText('Government Announcements')).toBeTruthy();
    expect(empty.getByText('No official announcements are currently available.')).toBeTruthy();
  });

  it('handles search, status filter, category filter, card selection and alerts CTA', async () => {
    const { getByTestId, getByText, props } = await renderCentre({
      announcements: [SAMPLE_PROPOSED],
    });

    expect(getByText('Proposed — Not Approved')).toBeTruthy();
    expect(getByText('Source Unavailable')).toBeTruthy();

    await fireEvent.changeText(getByTestId('announcements-search-input'), 'cement');
    expect(props.onChangeQuery).toHaveBeenCalledWith('cement');

    await fireEvent.press(getByTestId('status-chip-PROPOSED'));
    expect(props.onChangeStatusFilter).toHaveBeenCalledWith('PROPOSED');

    await fireEvent.press(getByTestId('announcement-category-fuel-energy-announcements'));
    expect(props.onSelectCategory).toHaveBeenCalledWith('fuel-energy-announcements');

    await fireEvent.press(getByTestId('announcement-card-ann-prop'));
    expect(props.onSelectAnnouncement).toHaveBeenCalledWith('ann-prop');

    await fireEvent.press(getByText('Choose My Alerts'));
    expect(props.onChooseMyAlerts).toHaveBeenCalledTimes(1);
  });
});

describe('Phase 6 AnnouncementDetailView', () => {
  it('renders proposed status, missing effective date, missing-source warning, history & share action', async () => {
    const { getByText, getByTestId, props } = await renderDetail();

    expect(getByText('Proposed — Not Approved')).toBeTruthy();
    expect(getByText('Explanatory Summary')).toBeTruthy();
    expect(getByText(/Effective date: Not specified in the available source/)).toBeTruthy();
    expect(getByText('Portland Cement (50kg Bag)')).toBeTruthy();
    expect(getByText('Status History')).toBeTruthy();
    expect(getByText('Initial proposal published.')).toBeTruthy();
    expect(getByTestId('announcement-missing-source-warning')).toBeTruthy();

    await fireEvent.press(getByTestId('announcement-share-button'));
    expect(props.onShare).toHaveBeenCalledTimes(1);
  });

  it('opens official source URL when a verified source document is linked', async () => {
    const onOpenSourceUrl = jest.fn();
    const verifiedAnnouncement: GovernmentAnnouncement = {
      ...SAMPLE_PROPOSED,
      status: 'APPROVED',
      source: {
        ...SAMPLE_PROPOSED.source,
        sourceTitle: 'Official Gazette Notice',
        sourceDocumentUrl: 'https://mti.gov.sl/gazette-22.pdf',
        verificationStatus: 'VERIFIED_OFFICIAL',
      },
    };

    const { getByText, getByTestId, queryByTestId } = await renderDetail({
      announcement: verifiedAnnouncement,
      onOpenSourceUrl,
    });

    expect(getByText('Approved')).toBeTruthy();
    expect(queryByTestId('announcement-missing-source-warning')).toBeNull();
    await fireEvent.press(getByTestId('announcement-open-source'));
    expect(onOpenSourceUrl).toHaveBeenCalledWith('https://mti.gov.sl/gazette-22.pdf');
  });
});
