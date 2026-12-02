import { COMMODITY_CATEGORIES, toggleCommodity } from '@/data/commodities';
import { DISTRICTS, getDistrict, PROVINCES, searchDistricts } from '@/data/districts';
import { fromRow, toRow } from '@/services/account/accountService';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '@/services/notifications/notificationPermission';

const mockNotifications = {
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  AndroidImportance: { DEFAULT: 3 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
};
jest.mock('expo-notifications', () => mockNotifications);

describe('district registry', () => {
  it('lists 16 unique districts, each in a known province', () => {
    expect(new Set(DISTRICTS.map((d) => d.code)).size).toBe(16);
    const provinces = PROVINCES.map((p) => p.code);
    DISTRICTS.forEach((d) => expect(provinces).toContain(d.provinceCode));
  });

  it('searches by district or province, ignoring case and spacing', () => {
    expect(searchDistricts('PORT  loko').map((d) => d.code)).toEqual(['port-loko']);
    expect(searchDistricts('north-west').map((d) => d.code)).toEqual([
      'kambia',
      'karene',
      'port-loko',
    ]);
    expect(searchDistricts('')).toHaveLength(16);
    expect(searchDistricts('atlantis')).toEqual([]);
  });

  it('resolves codes', () => {
    expect(getDistrict('bo')?.name).toBe('Bo');
    expect(getDistrict(null)).toBeUndefined();
  });
});

describe('commodity preferences', () => {
  it('toggles selections without mutating', () => {
    const initial = ['rice'];
    expect(toggleCommodity(initial, 'cement')).toEqual(['rice', 'cement']);
    expect(toggleCommodity(initial, 'rice')).toEqual([]);
    expect(initial).toEqual(['rice']);
  });

  it('has unique ids and contains no prices', () => {
    const ids = COMMODITY_CATEGORIES.flatMap((c) => c.commodities.map((item) => item.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(JSON.stringify(COMMODITY_CATEGORIES)).not.toMatch(/price|\d/i);
  });
});

describe('profile mapping', () => {
  it('never sends a role, even if one is injected', () => {
    const patch = { fullName: 'A B', role: 'admin' } as Parameters<typeof toRow>[0];
    expect(toRow(patch)).toEqual({ full_name: 'A B' });
  });

  it('applies safe defaults to empty rows', () => {
    const profile = fromRow({
      full_name: null,
      phone: null,
      district_code: null,
      locality: null,
      language: null,
      commodity_ids: null,
      notify_official: null,
      notify_price_updates: null,
      notify_price_movements: null,
      notify_district: null,
      setup_completed_at: null,
    });
    expect(profile).toMatchObject({ fullName: '', language: 'en', commodityIds: [], setupCompleted: false });
    expect(Object.values(profile.notifications)).toEqual([false, false, false, false]);
  });
});

describe('notification permission', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads status without prompting', async () => {
    mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
    expect(await getNotificationPermission()).toBe('undetermined');
    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('reports grant, denial and failure without throwing', async () => {
    mockNotifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
    expect(await requestNotificationPermission()).toBe('granted');
    mockNotifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false });
    expect(await requestNotificationPermission()).toBe('denied');
    mockNotifications.requestPermissionsAsync.mockRejectedValueOnce(new Error('native'));
    expect(await requestNotificationPermission()).toBe('unavailable');
  });
});
