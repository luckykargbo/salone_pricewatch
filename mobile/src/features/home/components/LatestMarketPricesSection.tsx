import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, EmptyState, SectionHeader } from '@/components';
import { useTheme } from '@/theme';
import { MarketPriceUpdateItem } from '@/types/dashboard';

import { formatLeonePrice, formatShortDate } from '../utils';

export interface LatestMarketPricesSectionProps {
  items: MarketPriceUpdateItem[];
  onViewAll: () => void;
}

export const LatestMarketPricesSection: React.FC<LatestMarketPricesSectionProps> = ({
  items,
  onViewAll,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Latest Market Prices"
        subtitle="Observed market prices — separate from official notices & forecasts"
        rightElement={
          <Pressable
            onPress={onViewAll}
            accessibilityRole="button"
            accessibilityLabel="View all commodity prices"
            testID="home-view-all-prices"
            hitSlop={8}
            style={styles.viewAllButton}
          >
            <Text style={[theme.typography.label, { color: theme.colors.secondary }]}>View All</Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={theme.colors.secondary}
              style={{ marginLeft: 2 }}
            />
          </Pressable>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          iconName="pricetag-outline"
          title="Market Prices Not Yet Available"
          description="Verified market-price observations have not been published to this dashboard yet. Real observations with market, unit, date, and source will appear here once connected."
          actionLabel="Explore Prices Section"
          onAction={onViewAll}
        />
      ) : (
        <AppCard variant="elevated" style={{ paddingVertical: theme.spacing.xs }}>
          {items.map((item, idx) => {
            const isVerified = item.verificationStatus === 'VERIFIED';
            const hasMovement = typeof item.movementPercent === 'number';
            const movementTone =
              hasMovement && item.movementPercent! > 0
                ? 'danger'
                : hasMovement && item.movementPercent! < 0
                  ? 'success'
                  : 'neutral';

            return (
              <View key={item.id}>
                <View style={[styles.row, { paddingVertical: theme.spacing.sm }]}>
                  <View style={styles.leftColumn}>
                    <View style={styles.titleLine}>
                      <Text
                        style={[theme.typography.subtitle, { color: theme.colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.commodityName}
                      </Text>
                      <Badge
                        label={isVerified ? 'Verified' : 'Unverified'}
                        variant={isVerified ? 'success' : 'warning'}
                        style={{ marginLeft: theme.spacing.xs }}
                      />
                    </View>
                    <Text
                      style={[
                        theme.typography.bodySmall,
                        { color: theme.colors.textSecondary, marginTop: 2 },
                      ]}
                      numberOfLines={1}
                    >
                      {item.marketName} • {item.districtName}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted, marginTop: 2 },
                      ]}
                      numberOfLines={1}
                    >
                      {formatShortDate(item.observedAt)} • Source: {item.source}
                    </Text>
                  </View>

                  <View style={styles.rightColumn}>
                    <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                      {formatLeonePrice(item.price, item.currencyCode === 'SLE' ? 'NLe' : item.currencyCode)}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      per {item.unit}
                    </Text>
                    {hasMovement ? (
                      <Badge
                        label={`${item.movementPercent! > 0 ? '+' : ''}${item.movementPercent!.toFixed(1)}%`}
                        variant={movementTone}
                        style={{ marginTop: 4, alignSelf: 'flex-end' }}
                      />
                    ) : null}
                  </View>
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
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftColumn: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  rightColumn: {
    alignItems: 'flex-end',
  },
});
