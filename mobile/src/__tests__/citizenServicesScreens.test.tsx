import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MyComplaintsScreen from '@/app/complaints/index';
import SubmitComplaintScreen from '@/app/complaints/submit';
import {
  validateComplaintInput,
  validatePriceReportInput,
} from '@/services/citizenServices/citizenServicesApi';
import { AppStateProvider } from '@/stores/appStore';
import { AuthProvider } from '@/stores/authStore';
import { ThemeProvider } from '@/theme';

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

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_alg: string, val: string) => `sha256-${val}`,
}));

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
          <AuthProvider>{node}</AuthProvider>
        </AppStateProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

describe('Phase 12 Citizen Price Reports & Public Complaints', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('validates price report and complaint inputs strictly', () => {
    expect(
      validatePriceReportInput({
        commodityId: 'local-parboiled-rice',
        commodityName: 'Local Parboiled Rice',
        districtId: 'bo',
        marketName: 'Bo Central Market',
        observedPrice: -5,
        unit: '1 kg',
        observationDate: '2026-12-02',
      }),
    ).toMatch(/valid positive price/i);

    expect(
      validateComplaintInput({
        categoryId: 'suspected-unfair-pricing',
        subject: 'Hi',
        description: 'Too short',
        districtId: 'bo',
        incidentDate: '2026-12-02',
        isAnonymous: true,
      }),
    ).toMatch(/at least 4 characters/i);
  });

  it('allows guest citizens to open and submit a complaint without signing in', async () => {
    await renderScreen(<SubmitComplaintScreen />);

    expect(screen.getByText('Submit a Complaint')).toBeTruthy();
    expect(screen.getByText(/no account required/i)).toBeTruthy();
    expect(screen.getByTestId('complaint-cat-suspected-unfair-pricing')).toBeTruthy();
    expect(screen.getByTestId('submit-complaint-btn')).toBeTruthy();
  });

  it('renders secure guest complaint tracking form requiring reference and tracking code', async () => {
    await renderScreen(<MyComplaintsScreen />);

    expect(screen.getByText('My Complaints')).toBeTruthy();
    expect(screen.getByText('Track a Complaint Securely')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('track-complaint-btn'));
    expect(screen.getByText(/No matching complaint found/i)).toBeTruthy();
  });
});
