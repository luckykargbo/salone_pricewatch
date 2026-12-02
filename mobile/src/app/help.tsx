import { useRouter } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';

import { AppCard, AppHeader, Divider, ScreenContainer, SectionHeader } from '@/components';
import { useTheme } from '@/theme';

const FAQ_ITEMS = [
  {
    q: 'Why do some commodities say "Price information not available yet"?',
    a: 'Salone PriceWatch never invents or estimates missing market prices. A price appears only when a verified observation exists for that commodity and unit.',
  },
  {
    q: 'Are Price Forecasts guaranteed future prices?',
    a: 'No. Forecasts are statistical estimates calculated on our Python server when enough historical market observations exist. They are separate from observed market prices and official government notices.',
  },
  {
    q: 'Can I use the app without creating an account?',
    a: 'Yes. Guest Mode lets you browse commodities, historical trends, forecasts, and official announcements. Creating an account is only needed for personal district preferences and price alert subscriptions.',
  },
  {
    q: 'How does Offline Access work?',
    a: 'Previously viewed public data is cached locally so you can review it when internet access is limited. Open App Settings to check your last sync time, run Sync Now, or clear cached public data.',
  },
] as const;

export default function HelpSupportScreen() {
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
          title="Help & Support"
          subtitle="Plain-language guide to Salone PriceWatch"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        <SectionHeader
          title="Frequently Asked Questions"
          subtitle="Understanding prices, alerts and forecasts"
        />
        <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
          {FAQ_ITEMS.map((item, idx) => (
            <View key={item.q} style={{ gap: 4 }}>
              <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                {item.q}
              </Text>
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                {item.a}
              </Text>
              {idx < FAQ_ITEMS.length - 1 ? <Divider spacingVertical={theme.spacing.xs} /> : null}
            </View>
          ))}
        </AppCard>
      </View>
    </ScreenContainer>
  );
}
