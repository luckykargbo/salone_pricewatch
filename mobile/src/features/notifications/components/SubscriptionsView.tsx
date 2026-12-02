import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  EmptyState,
  ScreenContainer,
  SearchInput,
  SectionHeader,
} from '@/components';
import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import { getDistrict } from '@/data/districts';
import { formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { CommoditySubscription } from '@/types/notifications';

export interface SubscriptionsViewProps {
  subscriptions: readonly CommoditySubscription[];
  onToggleCommodity: (commodityId: string) => void;
  onBack: () => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  subscriptions,
  onToggleCommodity,
  onBack,
}) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');

  const subscribedIds = useMemo(
    () => new Set(subscriptions.filter((s) => s.isActive).map((s) => s.commodityId)),
    [subscriptions],
  );

  const filteredCatalogue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOGUE_COMMODITIES.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.alternativeNames.some((alt) => alt.toLowerCase().includes(q))
      );
    });
  }, [query]);

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Commodity Subscriptions"
          subtitle="Follow essential commodities for verified price alerts"
          onBack={onBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title={`Following (${subscriptions.length})`}
            subtitle="Manage your active commodity price alert subscriptions"
          />

          {subscriptions.length === 0 ? (
            <EmptyState
              iconName="heart-outline"
              title="No Subscribed Commodities Yet"
              description="Select any essential commodity below to receive verified price updates and alerts."
            />
          ) : (
            <AppCard variant="elevated" style={{ paddingVertical: theme.spacing.xs }}>
              {subscriptions.map((sub, idx) => {
                const commodity = CATALOGUE_COMMODITIES.find((c) => c.id === sub.commodityId);
                const district = getDistrict(sub.districtId);
                return (
                  <View key={sub.id}>
                    <View style={[styles.row, { paddingVertical: theme.spacing.sm }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                          {commodity?.name ?? sub.commodityId}
                        </Text>
                        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                          Threshold: ±{sub.thresholdPercent}% •{' '}
                          {district ? district.name : 'All districts'} • Added{' '}
                          {formatShortDate(sub.createdAt)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => onToggleCommodity(sub.commodityId)}
                        accessibilityRole="button"
                        accessibilityLabel={`Unsubscribe from ${commodity?.name ?? sub.commodityId}`}
                        testID={`unsubscribe-${sub.commodityId}`}
                        hitSlop={8}
                      >
                        <Badge label="Unsubscribe" variant="danger" />
                      </Pressable>
                    </View>
                    {idx < subscriptions.length - 1 ? <Divider spacingVertical={0} /> : null}
                  </View>
                );
              })}
            </AppCard>
          )}
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Add Essential Commodities"
            subtitle="Tap to subscribe or unsubscribe independently"
          />
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search commodities to follow..."
            accessibilityLabel="Search commodities to subscribe"
          />
          <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
            {filteredCatalogue.map((c, idx) => {
              const following = subscribedIds.has(c.id);
              return (
                <View key={c.id}>
                  <Pressable
                    onPress={() => onToggleCommodity(c.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: following }}
                    testID={`toggle-sub-${c.id}`}
                    style={[styles.row, { paddingVertical: theme.spacing.sm, minHeight: 48 }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}>
                        {c.name}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        Unit: {c.unitOfMeasure}
                      </Text>
                    </View>
                    <Badge
                      label={following ? 'Following' : 'Follow'}
                      variant={following ? 'success' : 'primary'}
                      leftIcon={
                        <Ionicons
                          name={following ? 'checkmark' : 'add'}
                          size={12}
                          color={following ? theme.colors.success : theme.colors.primary}
                        />
                      }
                    />
                  </Pressable>
                  {idx < filteredCatalogue.length - 1 ? <Divider spacingVertical={0} /> : null}
                </View>
              );
            })}
          </AppCard>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
