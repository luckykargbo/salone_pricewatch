import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  InlineNotice,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  SelectableRow,
} from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { formatShortDate } from '@/features/home/utils';
import { LANGUAGES } from '@/i18n';
import { saveThemePreference } from '@/services/preferences/appPreferencesService';
import { useOfflineSync } from '@/stores/offlineStore';
import { ThemeMode, useTheme, useThemeControl } from '@/theme';

const APPEARANCE_OPTIONS: readonly { value: ThemeMode; label: string; description: string }[] = [
  { value: 'light', label: 'Light Mode', description: 'High-contrast daylight civic palette.' },
  { value: 'dark', label: 'Dark Mode', description: 'Low-glare dark interface for night reading.' },
  { value: 'system', label: 'System Default', description: 'Follows your device display setting.' },
];

export default function AppSettingsScreen() {
  const theme = useTheme();
  const { preference, setPreference } = useThemeControl();
  const router = useRouter();
  const offline = useOfflineSync();
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const handleSelectTheme = (mode: ThemeMode) => {
    setPreference(mode);
    void saveThemePreference(mode);
  };

  const handleClearCache = async () => {
    const removed = await offline.clearPublicCaches();
    setCacheMessage(
      removed > 0
        ? `Cleared ${removed} cached public record(s). Your sign-in session was not affected.`
        : 'No cached public records were stored on this device.',
    );
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="App Settings"
          subtitle="Appearance, language, currency and offline controls"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {/* A. Appearance */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Appearance"
            subtitle="Choose how Salone PriceWatch looks on this device"
          />
          <AppCard variant="outlined">
            {APPEARANCE_OPTIONS.map((opt) => (
              <SelectableRow
                key={opt.value}
                type="radio"
                label={opt.label}
                description={opt.description}
                selected={preference === opt.value}
                onPress={() => handleSelectTheme(opt.value)}
              />
            ))}
          </AppCard>
        </View>

        {/* B. Language */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Language"
            subtitle="English is complete; architecture is prepared for Sierra Leone languages"
          />
          <AppCard variant="outlined">
            {LANGUAGES.map((lang) => (
              <SelectableRow
                key={lang.code}
                type="radio"
                label={lang.label}
                description={
                  lang.available
                    ? 'Active application language'
                    : 'Not yet translated — planned for a future release'
                }
                selected={lang.code === 'en'}
                disabled={!lang.available}
                onPress={() => undefined}
              />
            ))}
          </AppCard>
        </View>

        {/* C. Currency & Measurement */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Currency & Measurement"
            subtitle="National market pricing conventions"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
            <View style={styles.rowBetween}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                Primary Currency
              </Text>
              <Badge label={`${APP_IDENTITY.currencySymbol} (${APP_IDENTITY.currencyCode})`} variant="primary" />
            </View>
            <Divider spacingVertical={theme.spacing.xxs} />
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              All observed market prices, historical trends, and forecasts are displayed in Sierra
              Leone New Leones ({APP_IDENTITY.currencySymbol} / {APP_IDENTITY.currencyCode}) using
              each observation&apos;s exact unit of measure. Currencies are never converted without
              a verified exchange-rate source.
            </Text>
          </AppCard>
        </View>

        {/* D. Accessibility */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Accessibility"
            subtitle="Designed for citizens across all digital literacy levels"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Respects Android and iOS system font scaling settings automatically.
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Interactive controls maintain accessible labels and minimum 44pt touch targets.
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Charts include plain-English text summaries and separate legends for screen readers.
            </Text>
          </AppCard>
        </View>

        {/* E. Offline Access & Data Synchronization */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Offline Access & Sync"
            subtitle="Manage cached public market information for low-connectivity areas"
          />
          <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                Connection Status
              </Text>
              <Badge
                label={
                  offline.syncStatus === 'syncing'
                    ? 'Syncing...'
                    : offline.isOffline
                      ? 'Offline'
                      : offline.syncStatus === 'synced'
                        ? 'Synchronized'
                        : 'Ready'
                }
                variant={
                  offline.isOffline
                    ? 'warning'
                    : offline.syncStatus === 'synced'
                      ? 'success'
                      : 'primary'
                }
              />
            </View>

            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              Last successful sync:{' '}
              {offline.lastSyncedAt ? formatShortDate(offline.lastSyncedAt) : 'Not yet synced'}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              Cached public entries on device: {offline.cachedEntriesCount}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {offline.lastSyncMessage}
            </Text>

            {cacheMessage ? <InlineNotice tone="info" message={cacheMessage} /> : null}

            <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.xs }}>
              <SecondaryButton
                label="Sync Now"
                variant="outline"
                loading={offline.syncStatus === 'syncing'}
                onPress={() => void offline.syncNow()}
                leftIcon={<Ionicons name="sync-outline" size={18} color={theme.colors.primary} />}
                testID="settings-sync-now"
              />
              <SecondaryButton
                label="Clear Cached Public Data"
                variant="ghost"
                onPress={() => void handleClearCache()}
                leftIcon={<Ionicons name="trash-outline" size={18} color={theme.colors.primary} />}
                testID="settings-clear-cache"
              />
            </View>
          </AppCard>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
