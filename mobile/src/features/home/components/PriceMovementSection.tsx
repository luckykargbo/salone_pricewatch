import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, EmptyState, SectionHeader } from '@/components';
import { useTheme } from '@/theme';
import { PriceMovementHighlight } from '@/types/dashboard';

import { formatLeonePrice } from '../utils';

export interface PriceMovementSectionProps {
  items: PriceMovementHighlight[];
}

export const PriceMovementSection: React.FC<PriceMovementSectionProps> = ({ items }) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Price Movement"
        subtitle="Computed only from comparable historical observations with matching units"
      />

      {items.length === 0 ? (
        <EmptyState
          iconName="analytics-outline"
          title="Insufficient historical data"
          description="Price movement highlights appear only when verified historical observations exist for the same commodity, specification, and unit of measurement."
        />
      ) : (
        <AppCard variant="elevated" style={{ paddingVertical: theme.spacing.xs }}>
          {items.map((item, idx) => {
            const symbol = item.currencyCode === 'SLE' ? 'NLe' : item.currencyCode;
            const variant =
              item.direction === 'UP'
                ? 'danger'
                : item.direction === 'DOWN'
                  ? 'success'
                  : 'neutral';
            const iconName =
              item.direction === 'UP'
                ? 'arrow-up'
                : item.direction === 'DOWN'
                  ? 'arrow-down'
                  : 'remove';
            const prefix = item.percentageChange > 0 ? '+' : '';

            return (
              <View key={item.id}>
                <View style={[styles.row, { paddingVertical: theme.spacing.sm }]}>
                  <View style={styles.leftColumn}>
                    <Text style={[theme.typography.subtitle, { color: theme.colors.textPrimary }]}>
                      {item.commodityName}
                    </Text>
                    <Text
                      style={[
                        theme.typography.bodySmall,
                        { color: theme.colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      {formatLeonePrice(item.previousPrice, symbol)} →{' '}
                      {formatLeonePrice(item.currentPrice, symbol)} / {item.unit}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted, marginTop: 2 },
                      ]}
                    >
                      Period: {item.comparisonPeriod}
                    </Text>
                  </View>

                  <Badge
                    label={`${prefix}${item.percentageChange.toFixed(1)}%`}
                    variant={variant}
                    leftIcon={
                      <Ionicons
                        name={iconName}
                        size={12}
                        color={
                          variant === 'danger'
                            ? theme.colors.danger
                            : variant === 'success'
                              ? theme.colors.success
                              : theme.colors.textSecondary
                        }
                      />
                    }
                  />
                </View>
                {idx < items.length - 1 ? <Divider spacingVertical={0} /> : null}
              </View>
            );
          })}
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftColumn: {
    flex: 1,
  },
});
