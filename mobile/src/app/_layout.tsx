import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppErrorBoundary } from '@/components/feedback/AppErrorBoundary';
import { AppDrawerMenu } from '@/components/navigation/AppDrawerMenu';
import { loadSavedThemePreference } from '@/services/preferences/appPreferencesService';
import { AccountProvider } from '@/stores/accountStore';
import { AppStateProvider, useAppState } from '@/stores/appStore';
import { AuthProvider } from '@/stores/authStore';
import { DrawerProvider } from '@/stores/drawerStore';
import { OfflineProvider } from '@/stores/offlineStore';
import { ThemeProvider, useTheme, useThemeControl } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden.
});

function RootNavigator() {
  const theme = useTheme();
  const { setPreference } = useThemeControl();
  const { isHydrated } = useAppState();

  useEffect(() => {
    let active = true;
    loadSavedThemePreference().then((saved) => {
      if (active && saved) {
        setPreference(saved);
      }
    });
    return () => {
      active = false;
    };
  }, [setPreference]);

  useEffect(() => {
    if (isHydrated) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [isHydrated]);

  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding/index" options={{ animation: 'fade' }} />
        <Stack.Screen name="welcome/index" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="prices/intelligence" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="prices/forecasts" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="prices/[commodityId]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="announcements/[announcementId]"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen name="notifications/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="notifications/preferences"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="notifications/subscriptions"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen name="settings/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="settings/privacy" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="reports/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="reports/submit" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="complaints/index" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="complaints/submit" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="about" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="help" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="auth/sign-in" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="auth/create-account" options={{ animation: 'slide_from_right' }} />
      </Stack>
      <AppDrawerMenu />
    </>
  );
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider initialMode="light">
          <AppStateProvider>
            <AuthProvider>
              <AccountProvider>
                <OfflineProvider>
                  <DrawerProvider>
                    <RootNavigator />
                  </DrawerProvider>
                </OfflineProvider>
              </AccountProvider>
            </AuthProvider>
          </AppStateProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}
