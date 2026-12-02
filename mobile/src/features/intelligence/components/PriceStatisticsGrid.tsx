import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, SectionHeader } from '@/components';
import { formatLeonePrice } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { BadgeVariant } from '@/types';
import { PriceMovementClassification, PriceStatisticsResult } from '@/types/intelligence';

export interface PriceStatisticsGridProps {
  stats: PriceStatisticsResult;
  periodLabel: string;
}

function getClassificationBadge(classification: PriceMovementClassification): {
  label: string;
  variant: BadgeVariant;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (classification) {
    case 'INCREASING':
      return { label: 'Increasing', variant: 'danger', icon: 'trending-up' };
    case 'DECREASING':
      return { label: 'Decreasing', variant: 'success', icon: 'trending-down' };
    case 'STABLE':
      return { label: 'Stable', variant: 'secondary', icon: 'remove' };
    case 'INSUFFICIENT_DATA':
      return { label: 'Insufficient Data', variant: 'neutral', icon: 'help-circle-outline' };
  }
}

export const PriceStatisticsGrid: React.FC<PriceStatisticsGridProps> = ({ stats, periodLabel }) => {
  const theme = useTheme();
  const movement = getClassificationBadge(stats.classification);

  const fmt = (val: number | null) => (val !== null ? formatLeonePrice(val) : '—');
  const fmtChange = () => {
    if (stats.absoluteChange === null || stats.percentageChange === null) return '—';
    const sign = stats.absoluteChange > 0 ? '+' : '';
    return `${sign}${formatLeonePrice(stats.absoluteChange)} (${sign}${stats.percentageChange.toFixed(1)}%)`;
  };

  const cards = [
    { id: 'latest', label: 'Latest Observed', value: fmt(stats.latest) },
    { id: 'previous', label: 'Previous Comparable', value: fmt(stats.previousComparable) },
    { id: 'min', label: 'Minimum Price', value: fmt(stats.min) },
    { id: 'max', label: 'Maximum Price', value: fmt(stats.max) },
    { id: 'average', label: 'Average Price', value: fmt(stats.average) },
    { id: 'median', label: 'Median Price', value: fmt(stats.median) },
    { id: 'change', label: 'Price Change', value: fmtChange() },
    { id: 'count', label: 'Observations', value: String(stats.observationCount) },
  ];

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Price Statistics & Movement"
        subtitle={`Period: ${periodLabel} • Unit: ${stats.unit}`}
        rightElement={<Badge label={movement.label} variant={movement.variant} />}
      />

      <AppCard variant="tinted">
        <Text style={[theme.typography.bodySmall, { color: theme.colors.primary }]}>
          {stats.classificationReason}
        </Text>
        {stats.excludedCount > 0 ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            {stats.excludedCount} unverified or incompatible-unit record(s) were excluded from
            these calculations.
          </Text>
        ) : null}
      </AppCard>

      <View style={[styles.grid, { gap: theme.spacing.xs }]}>
        {cards.map((item) => (
          <AppCard key={item.id} variant="outlined" style={styles.statCard}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {item.label}
            </Text>
            <Text
              testID={`stat-${item.id}`}
              style={[
                theme.typography.subtitle,
                {
                  color: item.value === '—' ? theme.colors.textMuted : theme.colors.primary,
                  marginTop: 4,
                },
              ]}
              numberOfLines={2}
            >
              {item.value}
            </Text>
          </AppCard>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 145,
    padding: 12,
  },
});
