import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { AccountGate } from '@/components';
import { NotificationPreferencesView } from '@/features/notifications/components/NotificationPreferencesView';
import { DEFAULT_EXTENDED_PREFERENCES } from '@/services/notifications/notificationRules';
import {
  getUserExtendedPreferences,
  saveUserExtendedPreferences,
} from '@/services/notifications/notificationService';
import { registerDevicePushToken } from '@/services/notifications/pushService';
import { useAuth } from '@/stores/authStore';
import { ExtendedNotificationPreferences } from '@/types/notifications';

function PreferencesContent({ userId }: { userId: string }) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<ExtendedNotificationPreferences>(DEFAULT_EXTENDED_PREFERENCES);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getUserExtendedPreferences(userId).then((loaded) => {
      if (active) setPrefs(loaded);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleChangePrefs = useCallback((patch: Partial<ExtendedNotificationPreferences>) => {
    setSavedFeedback(false);
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRequestPush = useCallback(async () => {
    const result = await registerDevicePushToken();
    if (result.ok) {
      setPrefs((prev) => ({ ...prev, pushEnabled: true }));
      setPushStatusMessage(`Push notifications enabled for this ${result.platform} device.`);
    } else {
      setPushStatusMessage(result.message);
    }
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    await saveUserExtendedPreferences(userId, prefs);
    setSaving(false);
    setSavedFeedback(true);
  }, [userId, prefs]);

  return (
    <NotificationPreferencesView
      prefs={prefs}
      pushStatusMessage={pushStatusMessage}
      saving={saving}
      savedFeedback={savedFeedback}
      onChangePrefs={handleChangePrefs}
      onRequestPushRegistration={() => void handleRequestPush()}
      onSave={() => void handleSave()}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
    />
  );
}

export default function NotificationPreferencesScreen() {
  const { user } = useAuth();
  return (
    <AccountGate
      title="Notification Preferences"
      purpose="manage your price alert thresholds, delivery frequency, and quiet hours"
      iconName="options-outline"
      returnTo="/account/notifications"
    >
      {() => (user ? <PreferencesContent userId={user.id} /> : null)}
    </AccountGate>
  );
}
