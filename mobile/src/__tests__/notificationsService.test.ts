import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  deduplicateNotifications,
  DEFAULT_EXTENDED_PREFERENCES,
  evaluatePriceAlertQualification,
  isWithinQuietHours,
  resolveNotificationRoute,
} from '@/services/notifications/notificationRules';
import {
  fetchNotifications,
  getUserExtendedPreferences,
  getUserSubscriptions,
  removeUserSubscription,
  saveUserExtendedPreferences,
  upsertUserSubscription,
  writeCachedNotifications,
} from '@/services/notifications/notificationService';
import { registerDevicePushToken } from '@/services/notifications/pushService';
import { NotificationItem } from '@/types/notifications';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

const mockExpoNotifications = {
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getExpoPushTokenAsync: jest.fn(),
};
jest.mock('expo-notifications', () => mockExpoNotifications);

function makeNotification(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: 'notif-1',
    eventKey: 'evt-rice-2026-11-28',
    title: 'Local Parboiled Rice price increased',
    message: 'Observed price rose by 8% at Big Market.',
    category: 'PRICE_MOVEMENT_ALERT',
    relatedCommodityId: 'local-parboiled-rice',
    relatedCommodityName: 'Local Parboiled Rice',
    relatedMarketName: 'Big Market',
    relatedDistrictName: 'Western Area Urban',
    relatedAnnouncementId: null,
    announcementStatusLabel: null,
    createdAt: '2026-11-28T10:00:00Z',
    isRead: false,
    isVerifiedSource: true,
    ...overrides,
  };
}

describe('Phase 7 notification rules, thresholds, quiet hours & deduplication', () => {
  it('evaluates verified price alert thresholds and rejects unverified or incompatible records', () => {
    const rise = evaluatePriceAlertQualification({
      previousPrice: 100,
      currentPrice: 112,
      previousUnit: '1 kg',
      currentUnit: '1 kg',
      thresholdPercent: 5,
      isVerified: true,
    });
    expect(rise.qualifies).toBe(true);
    expect(rise.direction).toBe('INCREASE');
    expect(rise.isSignificant).toBe(true);
    expect(rise.percentageChange).toBe(12);

    const minor = evaluatePriceAlertQualification({
      previousPrice: 100,
      currentPrice: 102,
      previousUnit: '1 kg',
      currentUnit: '1 kg',
      thresholdPercent: 5,
      isVerified: true,
    });
    expect(minor.qualifies).toBe(false);

    const unverified = evaluatePriceAlertQualification({
      previousPrice: 100,
      currentPrice: 130,
      previousUnit: '1 kg',
      currentUnit: '1 kg',
      thresholdPercent: 5,
      isVerified: false,
    });
    expect(unverified.qualifies).toBe(false);

    const badUnit = evaluatePriceAlertQualification({
      previousPrice: 100,
      currentPrice: 1800,
      previousUnit: '1 kg',
      currentUnit: '50 kg bag',
      thresholdPercent: 5,
      isVerified: true,
    });
    expect(badUnit.qualifies).toBe(false);
  });

  it('evaluates daytime and overnight quiet hours accurately', () => {
    expect(isWithinQuietHours(new Date('2026-11-28T23:30:00'), '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(new Date('2026-11-28T06:15:00'), '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(new Date('2026-11-28T12:00:00'), '22:00', '07:00')).toBe(false);
    expect(isWithinQuietHours(new Date('2026-11-28T14:00:00'), '13:00', '15:00')).toBe(true);
    expect(isWithinQuietHours(new Date('2026-11-28T14:00:00'), 'bad', '15:00')).toBe(false);
  });

  it('deduplicates notifications by id and eventKey', () => {
    const first = makeNotification({ id: 'n1', eventKey: 'evt-1' });
    const dupEvent = makeNotification({ id: 'n2', eventKey: 'evt-1' });
    const distinct = makeNotification({
      id: 'n3',
      eventKey: 'evt-2',
      createdAt: '2026-11-29T10:00:00Z',
    });

    const merged = deduplicateNotifications([first], [dupEvent, distinct]);
    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('n3');
  });

  it('resolves safe navigation destinations for every notification category', () => {
    expect(resolveNotificationRoute(makeNotification({ category: 'PRICE_MOVEMENT_ALERT' }))).toBe(
      '/prices/intelligence?commodityId=local-parboiled-rice',
    );
    expect(resolveNotificationRoute(makeNotification({ category: 'COMMODITY_PRICE_ALERT' }))).toBe(
      '/prices/local-parboiled-rice',
    );
    expect(
      resolveNotificationRoute(
        makeNotification({
          category: 'GOVERNMENT_ANNOUNCEMENT',
          relatedAnnouncementId: 'ann-42',
        }),
      ),
    ).toBe('/announcements/ann-42');
    expect(
      resolveNotificationRoute(
        makeNotification({
          category: 'GOVERNMENT_ANNOUNCEMENT',
          relatedAnnouncementId: null,
        }),
      ),
    ).toBe('/(tabs)/alerts');
  });
});

describe('Phase 7 subscriptions, preferences, offline cache & push registration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('persists commodity subscriptions and unsubscriptions per user', async () => {
    const now = '2026-11-28T10:00:00Z';
    await upsertUserSubscription({
      id: 'sub-1',
      userId: 'user-1',
      commodityId: 'local-parboiled-rice',
      districtId: 'bo',
      marketId: null,
      thresholdPercent: 5,
      frequency: 'IMMEDIATELY',
      isActive: true,
      createdAt: now,
      updatedAt: now,
      lastNotifiedAt: null,
    });

    expect(await getUserSubscriptions('user-1')).toHaveLength(1);
    expect(await getUserSubscriptions('user-2')).toHaveLength(0);

    await removeUserSubscription('user-1', 'local-parboiled-rice');
    expect(await getUserSubscriptions('user-1')).toHaveLength(0);
  });

  it('persists extended notification preferences including quiet hours', async () => {
    await saveUserExtendedPreferences('user-1', {
      ...DEFAULT_EXTENDED_PREFERENCES,
      percentageThreshold: 10,
      quietHoursEnabled: true,
      quietHoursStart: '21:30',
      quietHoursEnd: '06:30',
    });

    const loaded = await getUserExtendedPreferences('user-1');
    expect(loaded.percentageThreshold).toBe(10);
    expect(loaded.quietHoursEnabled).toBe(true);
    expect(loaded.quietHoursStart).toBe('21:30');
  });

  it('serves cached notifications when offline and returns empty list when backend unset', async () => {
    const unconnected = await fetchNotifications('user-1', { apiBaseUrl: '' });
    expect(unconnected.ok).toBe(true);
    if (!unconnected.ok) return;
    expect(unconnected.data.items).toEqual([]);

    await writeCachedNotifications([makeNotification()], '2026-11-28T10:00:00Z');
    const failingFetch = jest.fn(async () => {
      throw new Error('Offline');
    }) as unknown as typeof fetch;

    const offline = await fetchNotifications('user-1', {
      apiBaseUrl: 'https://api.example.sl',
      fetchImpl: failingFetch,
    });
    expect(offline.ok).toBe(true);
    if (!offline.ok) return;
    expect(offline.data.meta.isCached).toBe(true);
    expect(offline.data.items).toHaveLength(1);
  });

  it('handles push token registration grant, denial, and missing projectId gracefully', async () => {
    mockExpoNotifications.getPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      canAskAgain: false,
    });
    const denied = await registerDevicePushToken({ projectId: 'proj-1' });
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.reason).toBe('permission_denied');

    mockExpoNotifications.getPermissionsAsync.mockResolvedValueOnce({ granted: true });
    const missingId = await registerDevicePushToken();
    expect(missingId.ok).toBe(false);
    if (!missingId.ok) expect(missingId.reason).toBe('missing_project_id');

    mockExpoNotifications.getPermissionsAsync.mockResolvedValueOnce({ granted: true });
    mockExpoNotifications.getExpoPushTokenAsync.mockResolvedValueOnce({
      data: 'ExponentPushToken[mock-token]',
    });
    const granted = await registerDevicePushToken({ projectId: 'proj-1' });
    expect(granted.ok).toBe(true);
    if (granted.ok) expect(granted.token).toBe('ExponentPushToken[mock-token]');
  });
});
