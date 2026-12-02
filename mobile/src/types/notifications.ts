export type NotificationCategory =
  | 'COMMODITY_PRICE_ALERT'
  | 'PRICE_MOVEMENT_ALERT'
  | 'GOVERNMENT_ANNOUNCEMENT'
  | 'MARKET_DISTRICT_UPDATE'
  | 'SYSTEM';

export type AlertFrequency = 'IMMEDIATELY' | 'DAILY_SUMMARY' | 'WEEKLY_SUMMARY' | 'DISABLED';

export type NotificationFilterTab = 'all' | 'unread' | 'read';

export interface NotificationItem {
  id: string;
  eventKey: string;
  title: string;
  message: string;
  category: NotificationCategory;
  relatedCommodityId: string | null;
  relatedCommodityName: string | null;
  relatedMarketName: string | null;
  relatedDistrictName: string | null;
  relatedAnnouncementId: string | null;
  announcementStatusLabel: string | null;
  createdAt: string;
  isRead: boolean;
  isVerifiedSource: boolean;
}

export interface CommoditySubscription {
  id: string;
  userId: string;
  commodityId: string;
  districtId: string | null;
  marketId: string | null;
  thresholdPercent: number;
  frequency: AlertFrequency;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastNotifiedAt: string | null;
}

export interface ExtendedNotificationPreferences {
  // A. Price Alerts
  priceIncreaseEnabled: boolean;
  priceDecreaseEnabled: boolean;
  significantChangeEnabled: boolean;
  newObservationEnabled: boolean;
  percentageThreshold: number; // e.g., 5, 10, 15
  // B. Government Announcements
  governmentAnnouncementsEnabled: boolean;
  proposedAnnouncementsEnabled: boolean;
  approvedAnnouncementsEnabled: boolean;
  effectiveAnnouncementsEnabled: boolean;
  amendmentsWithdrawalsEnabled: boolean;
  // C. Location Preferences
  primaryDistrictId: string | null;
  additionalDistrictIds: string[];
  preferredMarketIds: string[];
  // D. Delivery Preferences
  pushEnabled: boolean;
  inAppEnabled: boolean;
  frequency: AlertFrequency;
  // E. Quiet Hours
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:MM (24h), e.g. '22:00'
  quietHoursEnd: string; // HH:MM (24h), e.g. '07:00'
  timezone: string;
}

export interface PushDeviceRegistration {
  id: string;
  pushToken: string;
  platform: 'android' | 'ios' | 'unknown';
  deviceIdentifier: string;
  isActive: boolean;
  lastRegisteredAt: string;
}

export interface NotificationsFetchMeta {
  source: 'backend' | 'cache' | 'unconnected';
  isCached: boolean;
  isBackendConnected: boolean;
  lastUpdatedAt: string | null;
}

export interface NotificationsPayload {
  items: NotificationItem[];
  meta: NotificationsFetchMeta;
}
