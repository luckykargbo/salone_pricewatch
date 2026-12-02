import { useRouter } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';

import { AppCard, AppHeader, Badge, Divider, ScreenContainer, SectionHeader } from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { useTheme } from '@/theme';

export default function AboutScreen() {
  const theme = useTheme();
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="About Salone PriceWatch"
          subtitle={APP_IDENTITY.tagline}
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
          <Badge label={APP_IDENTITY.phaseLabel} variant="primary" />
          <Text style={[theme.typography.titleMedium, { color: theme.colors.primary }]}>
            {APP_IDENTITY.name}
          </Text>
          <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
            {APP_IDENTITY.subtitle}. Built to give citizens across Sierra Leone transparent,
            accessible visibility into essential commodity prices, historical trends, official
            public notices, and statistical price forecasts.
          </Text>
        </AppCard>

        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Data Integrity & Separation"
            subtitle="Three distinct public information layers"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              1. Observed Market Prices — Recorded from verified market observations with exact
              date, location, unit, and source.
            </Text>
            <Divider spacingVertical={theme.spacing.xxs} />
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              2. Official Government Announcements — Published notices clearly attributed to their
              issuing public authority and never mixed with market averages.
            </Text>
            <Divider spacingVertical={theme.spacing.xxs} />
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              3. Statistical Price Forecasts — Server-computed estimates with uncertainty ranges
              and explicit disclaimers; never presented as guaranteed future prices.
            </Text>
          </AppCard>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader title="Privacy & Terms" subtitle="Citizen-first transparency" />
          <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              You can browse public prices, announcements, and forecasts in Guest Mode without
              creating an account. When you sign in, your authentication tokens are protected using
              device secure storage.
            </Text>
          </AppCard>
        </View>
      </View>
    </ScreenContainer>
  );
}
