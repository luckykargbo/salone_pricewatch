import AsyncStorage from '@react-native-async-storage/async-storage';

import { ANNOUNCEMENT_CATEGORIES } from '@/data/announcementCategories';
import {
  createUnconnectedAnnouncementsPayload,
  fetchAnnouncementById,
  fetchAnnouncements,
  writeCachedAnnouncements,
} from '@/services/announcements/announcementService';
import {
  buildAnnouncementShareText,
  DEFAULT_ANNOUNCEMENT_FILTERS,
  filterAnnouncements,
  formatAnnouncementDate,
  getAnnouncementStatusMeta,
  getVerificationStatusMeta,
  selectFeaturedAnnouncement,
} from '@/services/announcements/announcementUtils';
import { GovernmentAnnouncement } from '@/types/announcements';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

function makeAnnouncement(
  overrides: Partial<GovernmentAnnouncement> = {},
): GovernmentAnnouncement {
  return {
    id: 'ann-1',
    title: 'Revised Pump Price Schedule for Fuel',
    slug: 'revised-pump-price-schedule',
    summary: 'Official pump price adjustment for petrol and diesel.',
    isExplanatorySummary: false,
    fullContent: 'Full official notice text.',
    issuingAuthority: {
      id: 'pra',
      name: 'Petroleum Regulatory Agency',
      shortName: 'PRA',
      websiteUrl: 'https://pra.gov.sl',
      isVerifiedAuthority: true,
    },
    categoryId: 'fuel-energy-announcements',
    referenceNumber: 'PRA/2026/014',
    publicationDate: '2026-11-20T09:00:00Z',
    approvalDate: '2026-11-19T15:00:00Z',
    effectiveDate: '2026-11-21T00:00:00Z',
    expiryDate: null,
    withdrawalDate: null,
    status: 'EFFECTIVE',
    commodities: [
      {
        commodityId: 'petrol-pms',
        commodityName: 'Petrol (PMS)',
        specification: 'Standard retail pump petrol',
        price: 30,
        currencyCode: 'SLE',
        unit: '1 litre',
        applicableLocation: 'Nationwide',
        effectiveDate: '2026-11-21T00:00:00Z',
      },
    ],
    geographicScope: {
      scopeType: 'NATIONAL',
      label: 'Whole country (Sierra Leone)',
      areas: [],
    },
    source: {
      sourceTitle: 'PRA Press Release No. 14',
      issuingAuthorityName: 'Petroleum Regulatory Agency',
      sourceUrl: 'https://pra.gov.sl/notices/14',
      sourceDocumentUrl: 'https://pra.gov.sl/notices/14.pdf',
      sourceDocumentRef: 'PRA/2026/014',
      publicationDate: '2026-11-20T09:00:00Z',
      verificationStatus: 'VERIFIED_OFFICIAL',
      verificationMethod: 'Direct official portal verification',
      verifiedBy: 'Data Verification Unit',
      verifiedAt: '2026-11-20T10:00:00Z',
    },
    statusHistory: [
      {
        id: 'h-1',
        status: 'APPROVED',
        date: '2026-11-19T15:00:00Z',
        note: 'Approved by Board.',
        sourceRef: 'PRA/2026/014',
        versionNumber: 1,
      },
      {
        id: 'h-2',
        status: 'EFFECTIVE',
        date: '2026-11-21T00:00:00Z',
        note: 'Entered into force.',
        sourceRef: 'PRA/2026/014',
        versionNumber: 1,
      },
    ],
    isFeatured: true,
    createdAt: '2026-11-20T09:00:00Z',
    updatedAt: '2026-11-20T10:00:00Z',
    ...overrides,
  };
}

describe('Phase 6 announcement utilities, lifecycle & filtering', () => {
  it('defines all 7 expandable categories and clear lifecycle/verification labels', () => {
    expect(ANNOUNCEMENT_CATEGORIES).toHaveLength(7);
    expect(getAnnouncementStatusMeta('PROPOSED').label).toBe('Proposed — Not Approved');
    expect(getAnnouncementStatusMeta('APPROVED').label).toBe('Approved');
    expect(getAnnouncementStatusMeta('EFFECTIVE').label).toBe('Effective — In Force');
    expect(getAnnouncementStatusMeta('WITHDRAWN').label).toBe('Withdrawn');
    expect(getAnnouncementStatusMeta('EXPIRED').label).toBe('Expired');

    expect(getVerificationStatusMeta('VERIFIED_OFFICIAL').label).toBe('Verified Official Source');
    expect(getVerificationStatusMeta('SOURCE_UNAVAILABLE').description).toMatch(/cannot be confirmed/i);
  });

  it('never invents missing dates', () => {
    expect(formatAnnouncementDate(null)).toBe('Not specified in the available source');
    expect(formatAnnouncementDate('')).toBe('Not specified in the available source');
    expect(formatAnnouncementDate('not-a-date')).toBe('Not specified in the available source');
  });

  it('features ONLY verified non-withdrawn/non-expired announcements', () => {
    const unverified = makeAnnouncement({
      id: 'unv',
      isFeatured: true,
      source: {
        ...makeAnnouncement().source,
        verificationStatus: 'PENDING_VERIFICATION',
      },
    });
    expect(selectFeaturedAnnouncement([unverified])).toBeNull();

    const verified = makeAnnouncement({ id: 'ver' });
    expect(selectFeaturedAnnouncement([unverified, verified])?.id).toBe('ver');
  });

  it('supports combined search, status, category, authority, commodity, and date filters', () => {
    const fuelEffective = makeAnnouncement({ id: 'fuel-eff', status: 'EFFECTIVE' });
    const riceProposed = makeAnnouncement({
      id: 'rice-prop',
      title: 'Proposed Rice Import Tariff Review',
      categoryId: 'food-agriculture-policies',
      status: 'PROPOSED',
      referenceNumber: 'MTI/2026/009',
      publicationDate: '2026-10-10T00:00:00Z',
      effectiveDate: null,
      issuingAuthority: {
        id: 'mti',
        name: 'Ministry of Trade and Industry',
        shortName: 'MTI',
        websiteUrl: null,
        isVerifiedAuthority: true,
      },
      commodities: [
        {
          commodityId: 'local-parboiled-rice',
          commodityName: 'Local Parboiled Rice',
          specification: null,
          price: null,
          currencyCode: 'SLE',
          unit: '50 kg bag',
          applicableLocation: 'Western Area',
          effectiveDate: null,
        },
      ],
    });

    const items = [fuelEffective, riceProposed];

    expect(
      filterAnnouncements(items, ANNOUNCEMENT_CATEGORIES, {
        ...DEFAULT_ANNOUNCEMENT_FILTERS,
        query: 'MTI/2026/009',
      }).map((a) => a.id),
    ).toEqual(['rice-prop']);

    expect(
      filterAnnouncements(items, ANNOUNCEMENT_CATEGORIES, {
        ...DEFAULT_ANNOUNCEMENT_FILTERS,
        status: 'PROPOSED',
      }).map((a) => a.id),
    ).toEqual(['rice-prop']);

    expect(
      filterAnnouncements(items, ANNOUNCEMENT_CATEGORIES, {
        ...DEFAULT_ANNOUNCEMENT_FILTERS,
        categoryId: 'fuel-energy-announcements',
      }).map((a) => a.id),
    ).toEqual(['fuel-eff']);

    expect(
      filterAnnouncements(items, ANNOUNCEMENT_CATEGORIES, {
        ...DEFAULT_ANNOUNCEMENT_FILTERS,
        publishedAfter: '2026-11-01',
      }).map((a) => a.id),
    ).toEqual(['fuel-eff']);

    expect(
      filterAnnouncements(items, ANNOUNCEMENT_CATEGORIES, {
        ...DEFAULT_ANNOUNCEMENT_FILTERS,
        effectiveAfter: '2026-11-01',
      }).map((a) => a.id),
    ).toEqual(['fuel-eff']);
  });

  it('formats shareable text with explicit Proposed vs Approved vs Effective status', () => {
    const proposed = makeAnnouncement({ status: 'PROPOSED', effectiveDate: null });
    const text = buildAnnouncementShareText(proposed);
    expect(text).toContain('Status: Proposed — Not Approved');
    expect(text).toContain('Effective Date: Not specified in the available source');
    expect(text).toContain('https://pra.gov.sl/notices/14.pdf');
  });
});

describe('Phase 6 read-only announcementService & offline cache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns an honest empty list with zero fictional announcements when backend is unset', async () => {
    const res = await fetchAnnouncements({ apiBaseUrl: '' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.announcements).toEqual([]);
    expect(res.data.meta.isBackendConnected).toBe(false);
  });

  it('serves cached announcements on network failure and resolves detail from cache', async () => {
    const payload = createUnconnectedAnnouncementsPayload();
    payload.announcements = [makeAnnouncement({ id: 'cached-1' })];
    payload.meta.lastUpdatedAt = '2026-11-28T09:00:00Z';
    await writeCachedAnnouncements(payload);

    const failingFetch = jest.fn(async () => {
      throw new Error('Offline');
    }) as unknown as typeof fetch;

    const listRes = await fetchAnnouncements({
      apiBaseUrl: 'https://api.example.sl',
      fetchImpl: failingFetch,
    });
    expect(listRes.ok).toBe(true);
    if (!listRes.ok) return;
    expect(listRes.data.meta.isCached).toBe(true);
    expect(listRes.data.announcements).toHaveLength(1);

    const detailRes = await fetchAnnouncementById('cached-1', { apiBaseUrl: '' });
    expect(detailRes.ok).toBe(true);
    if (!detailRes.ok) return;
    expect(detailRes.data.id).toBe('cached-1');
  });
});
