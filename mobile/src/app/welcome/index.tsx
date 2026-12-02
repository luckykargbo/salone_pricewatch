import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  Badge,
  PrimaryButton,
  SalonePriceWatchLogo,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { useAppState } from '@/stores/appStore';
import { useTheme } from '@/theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { enterGuestMode } = useAppState();

  const handleContinueAsGuest = async () => {
    await enterGuestMode();
    router.replace('/(tabs)/home');
  };

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      contentContainerStyle={styles.scrollContainer}
    >
      <View style={styles.topSection}>
        <Badge
          label="Sierra Leone Public Information"
          variant="secondary"
          leftIcon={<Ionicons name="shield-checkmark" size={14} color={theme.colors.secondary} />}
          style={{ alignSelf: 'center', marginBottom: theme.spacing.lg }}
        />

        <SalonePriceWatchLogo size={84} variant="stacked" showTagline />

        <Text
          style={[
            theme.typography.body,
            styles.introText,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.md },
          ]}
        >
          Access transparent commodity price information, monitor verified market trends across
          districts, and stay informed with official public announcements.
        </Text>
      </View>

      <AppCard variant="tinted" style={{ marginVertical: theme.spacing.lg }}>
        <View style={styles.infoRow}>
          <Ionicons
            name="globe-outline"
            size={22}
            color={theme.colors.primary}
            style={{ marginRight: theme.spacing.sm, marginTop: 2 }}
          />
          <View style={styles.infoTextContainer}>
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Open Public Access — No Account Required
            </Text>
            <Text
              style={[
                theme.typography.bodySmall,
                { color: theme.colors.textSecondary, marginTop: theme.spacing.xxs },
              ]}
            >
              Public price information is designed to remain accessible to every citizen without
              registration. An account lets you save your district, commodities and alert
              preferences.
            </Text>
          </View>
        </View>
      </AppCard>

      <View style={[styles.actionsContainer, { gap: theme.spacing.sm }]}>
        <PrimaryButton
          label="Continue as Guest"
          onPress={handleContinueAsGuest}
          rightIcon={
            <Ionicons name="arrow-forward" size={18} color={theme.colors.textOnPrimary} />
          }
          accessibilityHint="Opens the Salone PriceWatch citizen app without creating an account"
        />

        <SecondaryButton
          label="Sign In"
          variant="outline"
          onPress={() => router.push('/auth/sign-in')}
          leftIcon={<Ionicons name="log-in-outline" size={18} color={theme.colors.primary} />}
          accessibilityHint="Opens the sign in form"
        />

        <SecondaryButton
          label="Create Account"
          variant="subtle"
          onPress={() => router.push('/auth/create-account')}
          leftIcon={<Ionicons name="person-add-outline" size={18} color={theme.colors.primary} />}
          accessibilityHint="Opens the registration form"
        />
      </View>

      <Text
        style={[
          theme.typography.caption,
          styles.footerMeta,
          { color: theme.colors.textMuted, marginTop: theme.spacing.xl },
        ]}
      >
        {APP_IDENTITY.name} • {APP_IDENTITY.phaseLabel}
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    justifyContent: 'space-between',
    paddingVertical: 24,
  },
  topSection: {
    alignItems: 'center',
    paddingTop: 12,
  },
  introText: {
    textAlign: 'center',
    maxWidth: 420,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoTextContainer: {
    flex: 1,
  },
  actionsContainer: {
    width: '100%',
  },
  footerMeta: {
    textAlign: 'center',
  },
});
