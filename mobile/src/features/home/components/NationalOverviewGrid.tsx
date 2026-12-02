import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, SectionHeader } from '@/components';
import { useTheme } from '@/theme';
import { NationalPriceOverviewSummary } from '@/types/dashboard';

export interface NationalOverviewGridProps {
  overview: NationalPriceOverviewSummary;
  districtName: string | null;
  isBackendConnected: boolean;
}

interface MetricCardSpec {
  id: string;
  label: string;
  value: number | null;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'primary' | 'secondary' | 'danger' | 'success';
}

export const NationalOverviewGrid: React.FC<NationalOverviewGridProps> = ({
  overview,
  districtName,
  isBackendConnected,
}) => {
  const theme = useTheme();

  const metrics: MetricCardSpec[] = [
    {
      id: 'commodities-monitored',
      label: 'Commodities monitored',
      value: overview.commoditiesMonitored,
      icon: 'layers-outline',
      tone: 'primary',
    },
    {
      id: 'verified-observations',
      label: 'Verified observations',
      value: overview.latestVerifiedObservations,
      icon: 'checkmark-done-outline',
      tone: 'secondary',
    },
    {
      id: 'rising-prices',
      label: 'Rising prices',
      value: overview.risingCount,
      icon: 'trending-up-outline',
      tone: 'danger',
    },
    {
      id: 'falling-prices',
      label: 'Falling prices',
      value: overview.fallingCount,
      icon: 'trending-down-outline',
      tone: 'success',
    },
  ];

  const getToneColors = (tone: MetricCardSpec['tone']) => {
    switch (tone) {
      case 'secondary':
        return { bg: theme.colors.secondarySoft, fg: theme.colors.secondary };
      case 'danger':
        return { bg: theme.colors.dangerSoft, fg: theme.colors.danger };
      case 'success':
        return { bg: theme.colors.successSoft, fg: theme.colors.success };
      default:
        return { bg: theme.colors.primarySoft, fg: theme.colors.primary };
    }
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="National Price Overview"
        subtitle={
          districtName
            ? `Summary metrics scoped to ${districtName}`
            : 'Verified summary across monitored commodities'
        }
        rightElement={
          !isBackendConnected ? <Badge label="Unavailable" variant="neutral" /> : undefined
        }
      />

      <View style={[styles.grid, { gap: theme.spacing.sm }]}>
        {metrics.map((item) => {
          const colors = getToneColors(item.tone);
          const hasValue = typeof item.value === 'number';
          return (
            <AppCard
              key={item.id}
              variant="elevated"
              style={styles.card}
              accessibilityLabel={`${item.label}: ${hasValue ? item.value : 'Unavailable'}`}
            >
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: colors.bg, borderRadius: theme.radius.md },
                ]}
              >
                <Ionicons name={item.icon} size={20} color={colors.fg} />
              </View>
              <Text
                testID={`overview-value-${item.id}`}
                style={[
                  theme.typography.h2,
                  {
                    color: hasValue ? theme.colors.textPrimary : theme.colors.textMuted,
                    marginTop: theme.spacing.sm,
                  },
                ]}
              >
                {typeof item.value === 'number' ? item.value.toLocaleString('en-US') : '—'}
              </Text>
              <Text
                style={[
                  theme.typography.bodySmall,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
                numberOfLines={2}
              >
                {item.label}
              </Text>
              {!hasValue ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, marginTop: 4 },
                  ]}
                >
                  Awaiting data
                </Text>
              ) : null}
            </AppCard>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 148,
  },
  iconCircle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
