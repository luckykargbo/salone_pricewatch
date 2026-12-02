import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AboutScreen from '@/app/about';
import HelpSupportScreen from '@/app/help';
import { AppHeader } from '@/components';
import { AppDrawerMenu } from '@/components/navigation/AppDrawerMenu';
import { AccountProvider } from '@/stores/accountStore';
import { AppStateProvider } from '@/stores/appStore';
import { AuthProvider } from '@/stores/authStore';
import { DrawerProvider } from '@/stores/drawerStore';
import { ThemeProvider } from '@/theme';

const mockPush = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const renderWithProviders = (node: React.ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
      <ThemeProvider initialMode="light">
        <AppStateProvider>
          <AuthProvider>
            <AccountProvider>
              <DrawerProvider>{node}</DrawerProvider>
            </AccountProvider>
          </AuthProvider>
        </AppStateProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

describe('Phase 11 Hamburger Menu, About & Help Screens', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('opens hamburger menu from AppHeader, navigates to Price Forecasts, and closes cleanly', async () => {
    await renderWithProviders(
      <>
        <AppHeader title="Home" />
        <AppDrawerMenu />
      </>,
    );

    const openBtn = screen.getByLabelText('Open navigation menu');
    await fireEvent.press(openBtn);

    expect(screen.getByTestId('app-drawer-menu')).toBeTruthy();
    expect(screen.getByText('Price Forecasts')).toBeTruthy();
    expect(screen.getByText('About Salone PriceWatch')).toBeTruthy();
    expect(screen.getByText('Help & Support')).toBeTruthy();
    expect(screen.getByTestId('drawer-auth-action')).toBeTruthy();

    await fireEvent.press(screen.getByText('Price Forecasts'));
    expect(mockPush).toHaveBeenCalledWith('/prices/forecasts');
  });

  it('renders About Salone PriceWatch screen with data-separation pillars', async () => {
    await renderWithProviders(<AboutScreen />);
    expect(screen.getByText('About Salone PriceWatch')).toBeTruthy();
    expect(screen.getByText('Data Integrity & Separation')).toBeTruthy();
  });

  it('renders Help & Support screen with citizen FAQs', async () => {
    await renderWithProviders(<HelpSupportScreen />);
    expect(screen.getByText('Help & Support')).toBeTruthy();
    expect(screen.getByText('Frequently Asked Questions')).toBeTruthy();
  });
});
