import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, EmptyState, SectionHeader } from '@/components';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { MarketComparisonResult, MarketComparisonSort } from '@/types/intelligence';

export interface MarketComparisonSectionProps {
  comparison: MarketComparisonResult;
  sortBy: MarketComparisonSort;
  onChangeSort: (sort: MarketComparisonSort) => void;
}

const SORT_TABS: readonly { value: MarketComparisonSort; label: string }[] = [
  { value: 'lowest', label: 'Lowest' },
  { value: 'highest', label: 'Highest' },
  { value: 'alpha', label: 'A–Z' },
];

export const MarketComparisonSection: React.FC<MarketComparisonSectionProps> = ({
  comparison,
  sortBy,
  onChangeSort,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Market Comparison"
        subtitle="Latest verified comparable price per registered market"
      />

      <View style={[styles.sortRow, { gap: theme.spacing.xs }]}>
        {SORT_TABS.map((tab) => {
          const active = sortBy === tab.value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => onChangeSort(tab.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              testID={`market-sort-${tab.value}`}
              style={[
                styles.sortChip,
                {
                  borderRadius: theme.radius.full,
                  backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                    fontWeight: theme.fontWeights.semibold,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {comparison.entries.length === 0 ? (
        <EmptyState
          iconName="storefront-outline"
          title="No Comparable Market Records Yet"
          description="Verified market observations with matching specifications and units will be compared here once available."
        />
      ) : (
        <AppCard variant="elevated" style={{ paddingVertical: theme.spacing.xs }}>
          {comparison.hasMixedObservationDates ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.warning, paddingVertical: theme.spacing.xs },
              ]}
            >
              Observations were collected on different dates; an older record may not reflect
              today&apos;s market price.
            </Text>
          ) : null}

          {comparison.entries.map((entry, idx) => (
            <View key={entry.marketId}>
              <View style={[styles.row, { paddingVertical: theme.spacing.sm }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.subtitle, { color: theme.colors.textPrimary }]}>
                    {entry.marketName}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {entry.districtName} • {formatShortDate(entry.observationDate)} • Source:{' '}
                    {entry.source}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                    {formatLeonePrice(entry.latestPrice)}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    per {entry.unit}
                  </Text>
                  <Badge label="Verified" variant="success" style={{ marginTop: 4 }} />
                </View>
              </View>
              {idx < comparison.entries.length - 1 ? <Divider spacingVertical={0} /> : null}
            </View>
          ))}
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
});
