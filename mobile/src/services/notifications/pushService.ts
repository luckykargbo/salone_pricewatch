import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import {
  getNotificationPermission,
  NotificationPermission,
  requestNotificationPermission,
} from './notificationPermission';

export interface PushTokenResult {
  ok: true;
  token: string;
  platform: 'android' | 'ios';
}

export interface PushTokenFailure {
  ok: false;
  reason: 'permission_denied' | 'unsupported_environment' | 'missing_project_id' | 'registration_failed';
  message: string;
}

export type PushRegistrationOutcome = PushTokenResult | PushTokenFailure;

function loadExpoNotifications(): typeof import('expo-notifications') | null {
  if (Platform.OS === 'web') return null;
  if (
    Platform.OS === 'android' &&
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications') as typeof import('expo-notifications');
  } catch {
    return null;
  }
}

/**
 * Configures Android notification channels for price alerts, official announcements,
 * and general system notices. Safe no-op on iOS and unsupported runtimes.
 */
export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const Notifications = loadExpoNotifications();
  if (!Notifications) return;

  try {
    await Promise.all([
      Notifications.setNotificationChannelAsync('price-alerts', {
        name: 'Commodity Price Alerts',
        importance: Notifications.AndroidImportance.HIGH,
      }),
      Notifications.setNotificationChannelAsync('official-announcements', {
        name: 'Official Government Announcements',
        importance: Notifications.AndroidImportance.HIGH,
      }),
      Notifications.setNotificationChannelAsync('system-updates', {
        name: 'Service Updates',
        importance: Notifications.AndroidImportance.DEFAULT,
      }),
    ]);
  } catch {
    // Non-fatal channel setup failure.
  }
}

/**
 * Requests OS permission (only after explicit citizen action) and obtains an Expo push token.
 * Handles Expo Go Android limitations, missing EAS projectId, and denied permissions gracefully.
 */
export async function registerDevicePushToken(
  options?: { projectId?: string },
): Promise<PushRegistrationOutcome> {
  const Notifications = loadExpoNotifications();
  if (!Notifications) {
    return {
      ok: false,
      reason: 'unsupported_environment',
      message:
        'Push token registration requires an Android/iOS development or production build (not supported on web or Expo Go for Android).',
    };
  }

  let permission: NotificationPermission = await getNotificationPermission();
  if (permission === 'undetermined') {
    permission = await requestNotificationPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      reason: 'permission_denied',
      message:
        'Push notification permission was not granted. You can still view all in-app notifications.',
    };
  }

  await ensureAndroidNotificationChannels();

  const easProjectId =
    options?.projectId ??
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;

  if (!easProjectId) {
    return {
      ok: false,
      reason: 'missing_project_id',
      message:
        'Expo EAS projectId is not configured yet. Configure EAS projectId before testing live push delivery.',
    };
  }

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId: easProjectId });
    return {
      ok: true,
      token: tokenResponse.data,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    };
  } catch {
    return {
      ok: false,
      reason: 'registration_failed',
      message: 'Could not register push token right now. Check connectivity and retry.',
    };
  }
}
