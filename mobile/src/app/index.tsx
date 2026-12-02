import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SalonePriceWatchLogo } from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/theme';

export default function SplashRoute() {
  const theme = useTheme();
  const { isHydrated, hasCompletedOnboarding, accessMode } = useAppState();
  const { status } = useAuth();

  if (isHydrated) {
    if (!hasCompletedOnboarding) {
      return <Redirect href="/onboarding" />;
    }
    // Guests never wait for session restoration.
    if (accessMode === 'guest' || status === 'authenticated') {
      return <Redirect href="/(tabs)/home" />;
    }
    if (status === 'password-recovery') {
      return <Redirect href="/auth/reset-password" />;
    }
    if (status !== 'initializing') {
      return <Redirect href="/welcome" />;
    }
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.primary }]}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <StatusBar style="light" />
      <View style={styles.tricolourTop}>
        <View style={[styles.tricolourSegment, { backgroundColor: theme.colors.saloneGreen }]} />
        <View style={[styles.tricolourSegment, { backgroundColor: theme.colors.saloneWhite }]} />
        <View style={[styles.tricolourSegment, { backgroundColor: theme.colors.saloneBlue }]} />
      </View>

      <View style={[styles.centerContent, { paddingHorizontal: theme.spacing.xl }]}>
        <SalonePriceWatchLogo size={96} variant="stacked" inverted showTagline />
      </View>

      <View style={[styles.footer, { paddingBottom: theme.spacing.xl }]}>
        <Text
          style={[
            theme.typography.caption,
            { color: 'rgba(255,255,255,0.72)', textAlign: 'center' },
          ]}
        >
          {APP_IDENTITY.country} • Public Commodity Price Information
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tricolourTop: {
    flexDirection: 'row',
    height: 4,
    width: '100%',
  },
  tricolourSegment: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
});
