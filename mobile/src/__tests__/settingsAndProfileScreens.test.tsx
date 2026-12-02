import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppSettingsScreen from '@/app/settings/index';
import PrivacySecurityScreen from '@/app/settings/privacy';
import { AppErrorBoundary } from '@/components/feedback/AppErrorBoundary';
import { AppStateProvider } from '@/stores/appStore';
import { AuthProvider } from '@/stores/authStore';
import { OfflineProvider } from '@/stores/offlineStore';
import { ThemeProvider } from '@/theme';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text: RNText } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(RNText, null, name),
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const renderScreen = (node: React.ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <AppStateProvider>
          <AuthProvider>
            <OfflineProvider>{node}</OfflineProvider>
          </AuthProvider>
        </AppStateProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

describe('Phase 10 App Settings, Privacy & Error Boundary', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('renders App Settings with Appearance, Language, Currency, Accessibility, and Offline controls', async () => {
    await renderScreen(<AppSettingsScreen />);

    expect(screen.getByText('App Settings')).toBeTruthy();
    expect(screen.getByText('Light Mode')).toBeTruthy();
    expect(screen.getByText('Dark Mode')).toBeTruthy();
    expect(screen.getByText('System Default')).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    expect(screen.getByText('NLe (SLE)')).toBeTruthy();
    expect(screen.getByTestId('settings-sync-now')).toBeTruthy();
    expect(screen.getByTestId('settings-clear-cache')).toBeTruthy();
  });

  it('requires explicit confirmation before enabling account deletion request on Privacy & Security', async () => {
    await renderScreen(<PrivacySecurityScreen />);

    expect(screen.getByText('Privacy & Security')).toBeTruthy();
    const deleteBtn = screen.getByTestId('privacy-request-deletion');
    await fireEvent.press(deleteBtn);
    // Notice should NOT appear before explicit checkbox confirmation
    expect(screen.queryByText(/Account deletion requires authorized server-side review/i)).toBeNull();

    await fireEvent.press(screen.getByText('I understand the consequences of account deletion'));
    await fireEvent.press(deleteBtn);
    expect(screen.getByText(/Account deletion requires authorized server-side review/i)).toBeTruthy();
  });

  it('AppErrorBoundary catches render errors safely without exposing stack traces', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const BrokenChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
      if (shouldThrow) {
        throw new Error('Sensitive internal stack details');
      }
      return <Text>Recovered OK</Text>;
    };

    await render(
      <AppErrorBoundary>
        <BrokenChild shouldThrow={true} />
      </AppErrorBoundary>,
    );

    expect(screen.getByTestId('app-error-boundary')).toBeTruthy();
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.queryByText(/Sensitive internal stack details/)).toBeNull();
    spy.mockRestore();
  });
});
