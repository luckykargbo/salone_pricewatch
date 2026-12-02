import {
  ExtendedNotificationPreferences,
  NotificationItem,
} from '@/types/notifications';

export const DEFAULT_EXTENDED_PREFERENCES: ExtendedNotificationPreferences = {
  priceIncreaseEnabled: true,
  priceDecreaseEnabled: true,
  significantChangeEnabled: true,
  newObservationEnabled: false,
  percentageThreshold: 5,
  governmentAnnouncementsEnabled: true,
  proposedAnnouncementsEnabled: false,
  approvedAnnouncementsEnabled: true,
  effectiveAnnouncementsEnabled: true,
  amendmentsWithdrawalsEnabled: true,
  primaryDistrictId: null,
  additionalDistrictIds: [],
  preferredMarketIds: [],
  pushEnabled: false,
  inAppEnabled: true,
  frequency: 'IMMEDIATELY',
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  timezone: 'Africa/Freetown',
};

export const SIGNIFICANT_MOVEMENT_PERCENT = 10;

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[\s_-]+/g, ' ').trim();

/**
 * Evaluates whether a verified price observation qualifies for a price alert.
 * Never compares incompatible units or zero/negative base prices.
 */
export function evaluatePriceAlertQualification(params: {
  previousPrice: number;
  currentPrice: number;
  previousUnit: string;
  currentUnit: string;
  thresholdPercent: number;
  isVerified: boolean;
}): {
  qualifies: boolean;
  direction: 'INCREASE' | 'DECREASE' | 'NONE';
  percentageChange: number | null;
  isSignificant: boolean;
  reason: string;
} {
  if (!params.isVerified) {
    return {
      qualifies: false,
      direction: 'NONE',
      percentageChange: null,
      isSignificant: false,
      reason: 'Unverified observations cannot trigger confirmed price alerts.',
    };
  }
  if (normalize(params.previousUnit) !== normalize(params.currentUnit)) {
    return {
      qualifies: false,
      direction: 'NONE',
      percentageChange: null,
      isSignificant: false,
      reason: 'Incompatible units cannot be compared.',
    };
  }
  if (!Number.isFinite(params.previousPrice) || params.previousPrice <= 0) {
    return {
      qualifies: false,
      direction: 'NONE',
      percentageChange: null,
      isSignificant: false,
      reason: 'Invalid previous price.',
    };
  }
  if (!Number.isFinite(params.currentPrice) || params.currentPrice <= 0) {
    return {
      qualifies: false,
      direction: 'NONE',
      percentageChange: null,
      isSignificant: false,
      reason: 'Invalid current price.',
    };
  }

  const pct = Number(
    (((params.currentPrice - params.previousPrice) / params.previousPrice) * 100).toFixed(2),
  );
  const absPct = Math.abs(pct);
  const threshold = Math.max(1, params.thresholdPercent);
  const qualifies = absPct >= threshold;
  const direction = pct > 0 ? 'INCREASE' : pct < 0 ? 'DECREASE' : 'NONE';
  const isSignificant = absPct >= SIGNIFICANT_MOVEMENT_PERCENT;

  return {
    qualifies,
    direction,
    percentageChange: pct,
    isSignificant,
    reason: qualifies
      ? `Observed ${direction.toLowerCase()} of ${absPct.toFixed(1)}% meets the ${threshold}% threshold.`
      : `Change of ${absPct.toFixed(1)}% is below the ${threshold}% threshold.`,
  };
}

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidQuietHourTime(value: string): boolean {
  return HHMM_RE.test(value.trim());
}

/**
 * Checks whether `now` falls inside quiet hours (supports overnight windows like 22:00–07:00).
 * During quiet hours, non-urgent push notifications are queued for later delivery rather than discarded.
 */
export function isWithinQuietHours(
  now: Date,
  startHHMM: string,
  endHHMM: string,
): boolean {
  if (!isValidQuietHourTime(startHHMM) || !isValidQuietHourTime(endHHMM)) return false;
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const currentMins = now.getHours() * 60 + now.getMinutes();

  if (startMins === endMins) return false;
  if (startMins < endMins) {
    return currentMins >= startMins && currentMins < endMins;
  }
  // Overnight window (e.g. 22:00 -> 07:00)
  return currentMins >= startMins || currentMins < endMins;
}

/**
 * Prevents duplicate notifications for the same underlying eventKey or notification id.
 */
export function deduplicateNotifications(
  existing: readonly NotificationItem[],
  incoming: readonly NotificationItem[],
): NotificationItem[] {
  const seenIds = new Set<string>();
  const seenEvents = new Set<string>();
  const merged: NotificationItem[] = [];

  for (const item of [...incoming, ...existing]) {
    if (seenIds.has(item.id)) continue;
    if (item.eventKey && seenEvents.has(item.eventKey)) continue;
    seenIds.add(item.id);
    if (item.eventKey) seenEvents.add(item.eventKey);
    merged.push(item);
  }

  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/**
 * Resolves a safe in-app Expo Router destination for a tapped notification.
 * Never returns an invalid or broken route.
 */
export function resolveNotificationRoute(item: NotificationItem): string {
  if (item.category === 'GOVERNMENT_ANNOUNCEMENT' && item.relatedAnnouncementId) {
    return `/announcements/${encodeURIComponent(item.relatedAnnouncementId)}`;
  }
  if (item.category === 'PRICE_MOVEMENT_ALERT' && item.relatedCommodityId) {
    return `/prices/intelligence?commodityId=${encodeURIComponent(item.relatedCommodityId)}`;
  }
  if (
    (item.category === 'COMMODITY_PRICE_ALERT' || item.category === 'MARKET_DISTRICT_UPDATE') &&
    item.relatedCommodityId
  ) {
    return `/prices/${encodeURIComponent(item.relatedCommodityId)}`;
  }
  if (item.category === 'GOVERNMENT_ANNOUNCEMENT') {
    return '/(tabs)/alerts';
  }
  if (item.category === 'MARKET_DISTRICT_UPDATE') {
    return '/(tabs)/prices';
  }
  return '/(tabs)/home';
}
