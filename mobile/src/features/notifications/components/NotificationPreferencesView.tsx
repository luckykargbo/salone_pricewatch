import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  InlineNotice,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  SwitchRow,
} from '@/components';
import { DISTRICTS } from '@/data/districts';
import { isValidQuietHourTime } from '@/services/notifications/notificationRules';
import { useTheme } from '@/theme';
import { AlertFrequency, ExtendedNotificationPreferences } from '@/types/notifications';

export interface NotificationPreferencesViewProps {
  prefs: ExtendedNotificationPreferences;
  pushStatusMessage: string | null;
  saving: boolean;
  savedFeedback: boolean;
  onChangePrefs: (patch: Partial<ExtendedNotificationPreferences>) => void;
  onRequestPushRegistration: () => void;
  onSave: () => void;
  onBack: () => void;
}

const THRESHOLDS = [5, 10, 15] as const;

const FREQUENCIES: readonly { value: AlertFrequency; label: string }[] = [
  { value: 'IMMEDIATELY', label: 'Immediately' },
  { value: 'DAILY_SUMMARY', label: 'Daily Summary' },
  { value: 'WEEKLY_SUMMARY', label: 'Weekly Summary' },
  { value: 'DISABLED', label: 'Disabled' },
];

export const NotificationPreferencesView: React.FC<NotificationPreferencesViewProps> = ({
  prefs,
  pushStatusMessage,
  saving,
  savedFeedback,
  onChangePrefs,
  onRequestPushRegistration,
  onSave,
  onBack,
}) => {
  const theme = useTheme();

  const quietHoursInvalid =
    prefs.quietHoursEnabled &&
    (!isValidQuietHourTime(prefs.quietHoursStart) || !isValidQuietHourTime(prefs.quietHoursEnd));

  const toggleAdditionalDistrict = (code: string) => {
    const exists = prefs.additionalDistrictIds.includes(code);
    onChangePrefs({
      additionalDistrictIds: exists
        ? prefs.additionalDistrictIds.filter((c) => c !== code)
        : [...prefs.additionalDistrictIds, code],
    });
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Notification Preferences"
          subtitle="Control price thresholds, announcements, locations & quiet hours"
          onBack={onBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {savedFeedback ? (
          <InlineNotice tone="success" message="Notification preferences saved." />
        ) : null}

        {/* A. Price Alerts */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Price Alerts"
            subtitle="Alerts trigger only from verified comparable market observations"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
            <SwitchRow
              label="Price increases"
              description="Notify when a subscribed commodity rises above your threshold"
              value={prefs.priceIncreaseEnabled}
              onValueChange={(priceIncreaseEnabled) => onChangePrefs({ priceIncreaseEnabled })}
            />
            <SwitchRow
              label="Price decreases"
              description="Notify when a subscribed commodity drops below your threshold"
              value={prefs.priceDecreaseEnabled}
              onValueChange={(priceDecreaseEnabled) => onChangePrefs({ priceDecreaseEnabled })}
            />
            <SwitchRow
              label="Significant price changes (≥10%)"
              description="Notify on major verified price movements"
              value={prefs.significantChangeEnabled}
              onValueChange={(significantChangeEnabled) =>
                onChangePrefs({ significantChangeEnabled })
              }
            />
            <SwitchRow
              label="New verified observations"
              description="Notify when new verified market prices are recorded"
              value={prefs.newObservationEnabled}
              onValueChange={(newObservationEnabled) => onChangePrefs({ newObservationEnabled })}
            />

            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
              ]}
            >
              Percentage Change Threshold
            </Text>
            <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
              {THRESHOLDS.map((pct) => {
                const active = prefs.percentageThreshold === pct;
                return (
                  <Pressable
                    key={pct}
                    onPress={() => onChangePrefs({ percentageThreshold: pct })}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    testID={`threshold-${pct}`}
                    style={[
                      styles.chip,
                      {
                        borderRadius: theme.radius.full,
                        backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary },
                      ]}
                    >
                      {pct}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </AppCard>
        </View>

        {/* B. Government Announcements */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Government Announcements"
            subtitle="Only verified official notices trigger announcement alerts"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
            <SwitchRow
              label="Proposed announcements"
              description="Clearly labeled as proposals (not yet approved)"
              value={prefs.proposedAnnouncementsEnabled}
              onValueChange={(proposedAnnouncementsEnabled) =>
                onChangePrefs({ proposedAnnouncementsEnabled })
              }
            />
            <SwitchRow
              label="Approved announcements"
              description="Notices approved by authorized institutions"
              value={prefs.approvedAnnouncementsEnabled}
              onValueChange={(approvedAnnouncementsEnabled) =>
                onChangePrefs({ approvedAnnouncementsEnabled })
              }
            />
            <SwitchRow
              label="Effective announcements"
              description="Notices entering into force on their effective date"
              value={prefs.effectiveAnnouncementsEnabled}
              onValueChange={(effectiveAnnouncementsEnabled) =>
                onChangePrefs({ effectiveAnnouncementsEnabled })
              }
            />
            <SwitchRow
              label="Amendments & withdrawals"
              description="Updates when an announcement is amended or withdrawn"
              value={prefs.amendmentsWithdrawalsEnabled}
              onValueChange={(amendmentsWithdrawalsEnabled) =>
                onChangePrefs({ amendmentsWithdrawalsEnabled })
              }
            />
          </AppCard>
        </View>

        {/* C. Location Preferences */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Location Preferences"
            subtitle="Select districts you want alerts for (GPS is never requested automatically)"
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: theme.spacing.xs }}
          >
            {DISTRICTS.map((d) => {
              const active = prefs.additionalDistrictIds.includes(d.code);
              return (
                <Pressable
                  key={d.code}
                  onPress={() => toggleAdditionalDistrict(d.code)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  testID={`pref-district-${d.code}`}
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor: active ? theme.colors.secondary : theme.colors.surface,
                      borderColor: active ? theme.colors.secondary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: active ? theme.colors.textOnSecondary : theme.colors.textPrimary },
                    ]}
                  >
                    {d.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* D. Delivery Preferences & Push Registration */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Delivery Preferences"
            subtitle="Choose how and how often you receive verified alerts"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            <SwitchRow
              label="In-app notifications"
              description="Always viewable in the Notifications centre even if push is disabled"
              value={prefs.inAppEnabled}
              onValueChange={(inAppEnabled) => onChangePrefs({ inAppEnabled })}
            />
            <SwitchRow
              label="Push notifications"
              description="Receive alerts on this device when OS permission is granted"
              value={prefs.pushEnabled}
              onValueChange={(pushEnabled) => onChangePrefs({ pushEnabled })}
            />

            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              Alert Frequency
            </Text>
            <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
              {FREQUENCIES.map((freq) => {
                const active = prefs.frequency === freq.value;
                return (
                  <Pressable
                    key={freq.value}
                    onPress={() => onChangePrefs({ frequency: freq.value })}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    testID={`frequency-${freq.value}`}
                    style={[
                      styles.chip,
                      {
                        borderRadius: theme.radius.full,
                        backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary },
                      ]}
                    >
                      {freq.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <SecondaryButton
              label="Enable & Register Device Push"
              variant="subtle"
              onPress={onRequestPushRegistration}
              testID="prefs-register-push"
            />
            {pushStatusMessage ? (
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {pushStatusMessage}
              </Text>
            ) : null}
          </AppCard>
        </View>

        {/* E. Quiet Hours */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Quiet Hours"
            subtitle="Non-urgent push alerts are queued during quiet hours and delivered later — never silently discarded"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            <SwitchRow
              label="Enable quiet hours"
              description="Pause non-urgent push notifications during your chosen hours"
              value={prefs.quietHoursEnabled}
              onValueChange={(quietHoursEnabled) => onChangePrefs({ quietHoursEnabled })}
            />
            {prefs.quietHoursEnabled ? (
              <View style={[styles.quietRow, { gap: theme.spacing.sm }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    Start (HH:MM)
                  </Text>
                  <TextInput
                    value={prefs.quietHoursStart}
                    onChangeText={(quietHoursStart) => onChangePrefs({ quietHoursStart })}
                    placeholder="22:00"
                    accessibilityLabel="Quiet hours start time"
                    testID="quiet-start-input"
                    style={[
                      styles.timeInput,
                      {
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.sm,
                        color: theme.colors.textPrimary,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    End (HH:MM)
                  </Text>
                  <TextInput
                    value={prefs.quietHoursEnd}
                    onChangeText={(quietHoursEnd) => onChangePrefs({ quietHoursEnd })}
                    placeholder="07:00"
                    accessibilityLabel="Quiet hours end time"
                    testID="quiet-end-input"
                    style={[
                      styles.timeInput,
                      {
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.sm,
                        color: theme.colors.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : null}
            {quietHoursInvalid ? (
              <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
                Enter quiet hours in 24-hour HH:MM format (e.g. 22:00 and 07:00).
              </Text>
            ) : null}
          </AppCard>
        </View>

        <PrimaryButton
          label="Save Notification Preferences"
          onPress={onSave}
          loading={saving}
          disabled={quietHoursInvalid}
          testID="prefs-save-button"
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  quietRow: {
    flexDirection: 'row',
  },
  timeInput: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
    fontSize: 14,
  },
});
