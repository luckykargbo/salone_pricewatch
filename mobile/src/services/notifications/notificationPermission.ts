import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

export type NotificationPermission = 'granted' | 'undetermined' | 'denied' | 'unavailable';

/** Loaded lazily: the module is unsupported on web and limited in Expo Go for Android. */
async function loadNotifications() {
  if (Platform.OS === 'web') return null;
  if (
    Platform.OS === 'android' &&
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-notifications') as typeof import('expo-notifications');
}

type NotificationsModule = NonNullable<Awaited<ReturnType<typeof loadNotifications>>>;
type PermissionResponse = Awaited<ReturnType<NotificationsModule['getPermissionsAsync']>>;

function toPermission(
  response: PermissionResponse,
  Notifications: NotificationsModule,
): NotificationPermission {
  if (
    response.granted ||
    response.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  ) {
    return 'granted';
  }
  return response.canAskAgain ? 'undetermined' : 'denied';
}

/** Reads the current status. Never shows a system prompt. */
export async function getNotificationPermission(): Promise<NotificationPermission> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return 'unavailable';
    return toPermission(await Notifications.getPermissionsAsync(), Notifications);
  } catch {
    return 'unavailable';
  }
}

/** Shows the system prompt. Call only from an explicit citizen action. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return 'unavailable';
    if (Platform.OS === 'android') {
      // Android 13+ does not show the prompt until a channel exists.
      await Notifications.setNotificationChannelAsync('price-updates', {
        name: 'Price updates and announcements',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    return toPermission(await Notifications.requestPermissionsAsync(), Notifications);
  } catch {
    return 'unavailable';
  }
}
