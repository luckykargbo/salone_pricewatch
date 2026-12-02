import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider } from '@/components';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { CatalogueCategory, CommodityCatalogueItem } from '@/types/commodities';

export interface CommodityCardProps {
  item: CommodityCatalogueItem;
  category: CatalogueCategory | null;
  onPress: () => void;
}

export const CommodityCard: React.FC<CommodityCardProps> = ({ item, category, onPress }) => {
  const theme = useTheme();
  const { commodity, latestVerifiedObservation, latestObservation, movementPercent } = item;

  const displayObservation = latestVerifiedObservation ?? latestObservation;
  const isVerified = displayObservation?.verificationStatus === 'VERIFIED';

  const statusBadge = displayObservation
    ? isVerified
      ? { label: 'Verified Market Price', variant: 'success' as const }
      : { label: 'Unverified Observation', variant: 'warning' as const }
    : { label: 'No Price Data', variant: 'neutral' as const };

  return (
    <AppCard
      variant="elevated"
      onPress={onPress}
      accessibilityLabel={`${commodity.name}, ${category?.name ?? 'Essential commodity'}, unit ${commodity.unitOfMeasure}. ${
        displayObservation
          ? `${formatLeonePrice(displayObservation.price)} per ${displayObservation.unit}, ${statusBadge.label}`
          : 'Price information not available yet.'
      }`}
    >
      <View testID={`commodity-card-${commodity.id}`}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.primarySoft,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Ionicons
              name={category?.icon ?? 'pricetag-outline'}
              size={22}
              color={theme.colors.primary}
            />
          </View>

          <View style={styles.titleBlock}>
            <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]} numberOfLines={2}>
              {commodity.name}
            </Text>
            <Text
              style={[theme.typography.caption, { color: theme.colors.secondary, marginTop: 2 }]}
              numberOfLines={1}
            >
              {category?.name ?? 'Essential Good'} • Unit: {commodity.unitOfMeasure}
            </Text>
            <Text
              style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 2 }]}
              numberOfLines={1}
            >
              {commodity.specification}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
        </View>

        <Divider spacingVertical={theme.spacing.sm} />

        <View style={styles.bottomRow}>
          <View style={{ flex: 1 }}>
            {displayObservation ? (
              <>
                <View style={styles.priceLine}>
                  <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
                    {formatLeonePrice(
                      displayObservation.price,
                      displayObservation.currencyCode === 'SLE'
                        ? 'NLe'
                        : displayObservation.currencyCode,
                    )}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textMuted, marginLeft: 6 },
                    ]}
                  >
                    / {displayObservation.unit}
                  </Text>
                </View>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                  numberOfLines={1}
                >
                  {displayObservation.marketName}, {displayObservation.districtName} •{' '}
                  {formatShortDate(displayObservation.observedAt)}
                </Text>
              </>
            ) : (
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                Price information not available yet.
              </Text>
            )}
          </View>

          <View style={styles.badgesColumn}>
            <Badge label={statusBadge.label} variant={statusBadge.variant} />
            {typeof movementPercent === 'number' ? (
              <Badge
                label={`${movementPercent > 0 ? '+' : ''}${movementPercent.toFixed(1)}%`}
                variant={movementPercent > 0 ? 'danger' : movementPercent < 0 ? 'success' : 'neutral'}
                style={{ marginTop: 4, alignSelf: 'flex-end' }}
              />
            ) : null}
          </View>
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  badgesColumn: {
    alignItems: 'flex-end',
  },
});
