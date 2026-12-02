import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import {
  AccountGate,
  AccountStepFooter,
  AppCard,
  AuthScreen,
  InlineNotice,
  SecondaryButton,
  SectionHeader,
  SwitchRow,
} from '@/components';
import { getDistrict } from '@/data/districts';
import { useAccountStep } from '@/hooks/useAccountStep';
import { CitizenProfile, NotificationPreferences } from '@/services/account/accountService';
import { errorMessage } from '@/services/auth/authErrors';
import {
  getNotificationPermission,
  NotificationPermission,
  requestNotificationPermission,
} from '@/services/notifications/notificationPermission';
import { useTheme } from '@/theme';

function PermissionCard() {
  const theme = useTheme();
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () =>
      getNotificationPermission().then((value) => {
        if (active) setPermission(value);
      });
    void refresh();
    // Picks up a change made in system settings.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  if (permission === null) return null;
  if (permission === 'granted') {
    return <InlineNotice tone="success" message="Notifications are allowed on this phone." />;
  }
  if (permission === 'unavailable') {
    return (
      <InlineNotice
        tone="info"
        message="Device notifications are not available here. Your choices are still saved."
      />
    );
  }
  if (permission === 'denied') {
    return (
      <View style={{ gap: theme.spacing.xs }}>
        <InlineNotice
          tone="warning"
          message="Notifications are turned off for this app. Everything else works normally; you can allow them in your phone settings."
        />
        <SecondaryButton
          label="Open Phone Settings"
          variant="outline"
          onPress={() => void Linking.openSettings().catch(() => undefined)}
        />
      </View>
    );
  }
  return (
    <SecondaryButton
      label="Allow Notifications"
      variant="outline"
      onPress={() => void requestNotificationPermission().then(setPermission)}
      accessibilityHint="Your phone will ask for permission"
    />
  );
}

function NotificationForm({ profile }: { profile: CitizenProfile }) {
  const theme = useTheme();
  const step = useAccountStep('notifications');
  const [prefs, setPrefs] = useState(profile.notifications);

  const update = (patch: Partial<NotificationPreferences>) =>
    setPrefs((prev) => ({ ...prev, ...patch }));
  const districtName = getDistrict(profile.districtCode)?.name;

  return (
    <AuthScreen
      title="Notifications"
      subtitle={step.subtitle}
      footer={
        <AccountStepFooter
          {...step}
          onSave={() => void step.saveAndAdvance({ notifications: prefs })}
          onSkip={step.skip}
        />
      }
    >
      {step.failure ? <InlineNotice tone="danger" message={errorMessage(step.failure)} /> : null}
      <SectionHeader title="What would you like to hear about?" />
      <AppCard variant="outlined">
        <View style={{ gap: theme.spacing.md }}>
          <SwitchRow
            label="Official government announcements"
            description="Verified public notices about prices"
            value={prefs.officialAnnouncements}
            onValueChange={(officialAnnouncements) => update({ officialAnnouncements })}
          />
          <SwitchRow
            label="Commodity price updates"
            description="New prices for commodities you follow"
            value={prefs.priceUpdates}
            onValueChange={(priceUpdates) => update({ priceUpdates })}
          />
          <SwitchRow
            label="Price movement alerts"
            description="Notable increases and decreases"
            value={prefs.priceMovements}
            onValueChange={(priceMovements) => update({ priceMovements })}
          />
          <SwitchRow
            label="Selected district alerts"
            description={
              districtName ? `Updates for ${districtName}` : 'Applies once you select a district'
            }
            value={prefs.districtAlerts}
            onValueChange={(districtAlerts) => update({ districtAlerts })}
          />
        </View>
      </AppCard>
      <SectionHeader
        title="Alerts on this phone"
        subtitle="With your permission, the app can tell you about the topics above even when it is closed. Alerts will begin once the notification service is connected. This is optional."
      />
      <PermissionCard />
    </AuthScreen>
  );
}

export default function NotificationsScreen() {
  return (
    <AccountGate
      title="Notifications"
      purpose="choose your alerts"
      iconName="notifications-outline"
      returnTo="/account/notifications"
    >
      {(profile) => <NotificationForm profile={profile} />}
    </AccountGate>
  );
}
