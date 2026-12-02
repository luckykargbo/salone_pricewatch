import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  NotificationCentreView,
  NotificationCentreViewProps,
} from '@/features/notifications/components/NotificationCentreView';
import { NotificationPreferencesView } from '@/features/notifications/components/NotificationPreferencesView';
import { SubscriptionsView } from '@/features/notifications/components/SubscriptionsView';
import { DEFAULT_EXTENDED_PREFERENCES } from '@/services/notifications/notificationRules';
import { ThemeProvider } from '@/theme';
import { NotificationItem } from '@/types/notifications';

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

const SAMPLE_NOTIF: NotificationItem = {
  id: 'n-1',
  eventKey: 'evt-1',
  title: 'Approved Fuel Price Notice',
  message: 'PRA approved updated pump prices.',
  category: 'GOVERNMENT_ANNOUNCEMENT',
  relatedCommodityId: null,
  relatedCommodityName: null,
  relatedMarketName: null,
  relatedDistrictName: null,
  relatedAnnouncementId: 'ann-1',
  announcementStatusLabel: 'Approved',
  createdAt: '2026-11-28T09:00:00Z',
  isRead: false,
  isVerifiedSource: true,
};

async function renderCentre(overrides: Partial<NotificationCentreViewProps> = {}) {
  const props: NotificationCentreViewProps = {
    status: 'ready',
    errorMessage: null,
    items: [],
    unreadCount: 0,
    activeTab: 'all',
    meta: {
      source: 'unconnected',
      isCached: false,
      isBackendConnected: false,
      lastUpdatedAt: null,
    },
    isAuthenticated: false,
    isRefreshing: false,
    onBack: jest.fn(),
    onChangeTab: jest.fn(),
    onPressNotification: jest.fn(),
    onMarkAsRead: jest.fn(),
    onMarkAllAsRead: jest.fn(),
    onDismiss: jest.fn(),
    onOpenPreferences: jest.fn(),
    onOpenSubscriptions: jest.fn(),
    onSignIn: jest.fn(),
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };

  const utils = await render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <NotificationCentreView {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { ...utils, props };
}

describe('Phase 7 NotificationCentreView', () => {
  it('renders guest prompt, empty state, loading and error states', async () => {
    const loading = await renderCentre({ status: 'loading' });
    expect(loading.getByText('Loading notifications...')).toBeTruthy();

    const onRetry = jest.fn();
    const errored = await renderCentre({
      status: 'error',
      errorMessage: 'Notifications offline.',
      onRetry,
    });
    await fireEvent.press(errored.getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    const guest = await renderCentre();
    expect(guest.getByText('Guest Mode — Public Alerts Only')).toBeTruthy();
    expect(guest.getByText('No Notifications Available Yet')).toBeTruthy();
    await fireEvent.press(guest.getByTestId('notifications-guest-signin'));
    expect(guest.props.onSignIn).toHaveBeenCalledTimes(1);
  });

  it('supports read/unread actions, mark all read, dismiss, and cache banner', async () => {
    const { getByTestId, props } = await renderCentre({
      isAuthenticated: true,
      items: [SAMPLE_NOTIF],
      unreadCount: 1,
      meta: {
        source: 'cache',
        isCached: true,
        isBackendConnected: false,
        lastUpdatedAt: '2026-11-28T09:00:00Z',
      },
    });

    expect(getByTestId('notifications-cache-banner')).toBeTruthy();

    await fireEvent.press(getByTestId('notifications-mark-all-read'));
    expect(props.onMarkAllAsRead).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('mark-read-n-1'));
    expect(props.onMarkAsRead).toHaveBeenCalledWith('n-1');

    await fireEvent.press(getByTestId('dismiss-n-1'));
    expect(props.onDismiss).toHaveBeenCalledWith('n-1');

    await fireEvent.press(getByTestId('notification-item-n-1'));
    expect(props.onPressNotification).toHaveBeenCalledWith(SAMPLE_NOTIF);
  });
});

describe('Phase 7 NotificationPreferencesView & SubscriptionsView', () => {
  it('updates threshold, frequency, push registration and save actions', async () => {
    const onChangePrefs = jest.fn();
    const onRequestPushRegistration = jest.fn();
    const onSave = jest.fn();

    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <ThemeProvider initialMode="light">
          <NotificationPreferencesView
            prefs={DEFAULT_EXTENDED_PREFERENCES}
            pushStatusMessage={null}
            saving={false}
            savedFeedback={false}
            onChangePrefs={onChangePrefs}
            onRequestPushRegistration={onRequestPushRegistration}
            onSave={onSave}
            onBack={jest.fn()}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(getByTestId('threshold-10'));
    expect(onChangePrefs).toHaveBeenCalledWith({ percentageThreshold: 10 });

    await fireEvent.press(getByTestId('frequency-DAILY_SUMMARY'));
    expect(onChangePrefs).toHaveBeenCalledWith({ frequency: 'DAILY_SUMMARY' });

    await fireEvent.press(getByTestId('prefs-register-push'));
    expect(onRequestPushRegistration).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('prefs-save-button'));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('toggles commodity subscriptions cleanly', async () => {
    const onToggleCommodity = jest.fn();
    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <ThemeProvider initialMode="light">
          <SubscriptionsView
            subscriptions={[]}
            onToggleCommodity={onToggleCommodity}
            onBack={jest.fn()}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(getByTestId('toggle-sub-local-parboiled-rice'));
    expect(onToggleCommodity).toHaveBeenCalledWith('local-parboiled-rice');
  });
});
