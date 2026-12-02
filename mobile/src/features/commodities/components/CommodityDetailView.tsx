import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { canCompareObservations } from '@/services/commodities/commodityFilter';
import { useTheme } from '@/theme';
import {
  CommodityDetailRecord,
  HistoryGranularity,
} from '@/types/commodities';

export interface CommodityDetailViewProps {
  status: 'loading' | 'ready' | 'not_found' | 'error';
  record: CommodityDetailRecord | null;
  errorMessage: string | null;
  onBack: () => void;
  onRetry: () => void;
  onSelectRelated: (commodityId: string) => void;
  onViewFullPriceHistory?: () => void;
  onViewPriceForecasts?: () => void;
  isSubscribed?: boolean;
  onToggleSubscription?: () => void;
  subscriptionNote?: string | null;
}

const GRANULARITY_TABS: readonly { value: HistoryGranularity; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export const CommodityDetailView: React.FC<CommodityDetailViewProps> = ({
  status,
  record,
  errorMessage,
  onBack,
  onRetry,
  onSelectRelated,
  onViewFullPriceHistory,
  onViewPriceForecasts,
  isSubscribed = false,
  onToggleSubscription,
  subscriptionNote,
}) => {
  const theme = useTheme();
  const [granularity, setGranularity] = useState<HistoryGranularity>('weekly');

  const comparableGroups = useMemo(() => {
    if (!record || record.observations.length < 2) {
      return { comparable: record?.observations ?? [], hasIncompatibleUnits: false };
    }
    const base = record.latestVerifiedObservation ?? record.observations[0];
    const comparable = record.observations.filter((obs) => canCompareObservations(base, obs));
    return {
      comparable,
      hasIncompatibleUnits: comparable.length < record.observations.length,
    };
  }, [record]);

  const filteredHistory = useMemo(() => {
    if (!record) return [];
    return record.historicalObservations.filter((h) => h.granularity === granularity);
  }, [record, granularity]);

  if (status === 'loading') {
    return (
      <ScreenContainer
        scroll={false}
        header={<AppHeader title="Commodity Details" onBack={onBack} showBrandAccent />}
      >
        <LoadingIndicator fullScreen message="Loading commodity details..." />
      </ScreenContainer>
    );
  }

  if (status === 'not_found' || status === 'error' || !record) {
    return (
      <ScreenContainer
        scroll={false}
        header={<AppHeader title="Commodity Details" onBack={onBack} showBrandAccent />}
      >
        <View style={styles.centered}>
          <ErrorState
            title={status === 'not_found' ? 'Commodity Not Found' : 'Unable to Load Commodity'}
            description={errorMessage ?? 'Could not load this commodity right now.'}
            onRetry={status === 'not_found' ? onBack : onRetry}
            retryLabel={status === 'not_found' ? 'Back to Catalogue' : 'Try Again'}
          />
        </View>
      </ScreenContainer>
    );
  }

  const { commodity, category, latestVerifiedObservation, relatedCommodities } = record;

  return (
    <ScreenContainer
      header={
        <AppHeader
          title={commodity.name}
          subtitle={category?.name ?? 'Essential Commodity'}
          onBack={onBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {/* A. Commodity Header */}
        <AppCard variant="elevated">
          <View style={styles.headerTop}>
            <View
              style={[
                styles.heroIcon,
                { backgroundColor: theme.colors.primarySoft, borderRadius: theme.radius.lg },
              ]}
            >
              <Ionicons
                name={category?.icon ?? 'pricetag-outline'}
                size={28}
                color={theme.colors.primary}
              />
            </View>
            <View style={{ flex: 1, marginLeft: theme.spacing.sm }}>
              <Badge label={category?.name ?? 'Essential Good'} variant="secondary" />
              <Text
                style={[theme.typography.h2, { color: theme.colors.primary, marginTop: 6 }]}
                accessibilityRole="header"
              >
                {commodity.name}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 2 }]}>
                ID: {commodity.id} • Standard unit: {commodity.unitOfMeasure}
              </Text>
            </View>
          </View>

          <Text
            style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: theme.spacing.md }]}
          >
            {commodity.description}
          </Text>

          <Divider spacingVertical={theme.spacing.sm} />

          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Specification
              </Text>
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary, marginTop: 2 }]}>
                {commodity.specification}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Unit of Measure
              </Text>
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary, marginTop: 2 }]}>
                {commodity.unitOfMeasure}
              </Text>
            </View>
          </View>

          {onToggleSubscription ? (
            <View style={{ marginTop: theme.spacing.md, gap: theme.spacing.xs }}>
              <SecondaryButton
                label={isSubscribed ? 'Following — Manage Price Alerts' : 'Follow this commodity'}
                variant={isSubscribed ? 'subtle' : 'outline'}
                onPress={onToggleSubscription}
                leftIcon={
                  <Ionicons
                    name={isSubscribed ? 'notifications' : 'notifications-outline'}
                    size={16}
                    color={theme.colors.primary}
                  />
                }
                testID="detail-toggle-subscription"
              />
              {subscriptionNote ? (
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {subscriptionNote}
                </Text>
              ) : null}
            </View>
          ) : null}
        </AppCard>

        {/* B. Current Price Information (Observed Market Price ONLY) */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Current Observed Market Price"
            subtitle="Latest verified market observation — not a national average or official notice"
          />

          {latestVerifiedObservation ? (
            <AppCard variant="elevated">
              <View style={styles.priceHeaderRow}>
                <View>
                  <Text
                    testID="detail-current-price"
                    style={[theme.typography.display, { color: theme.colors.primary }]}
                  >
                    {formatLeonePrice(
                      latestVerifiedObservation.price,
                      latestVerifiedObservation.currencyCode === 'SLE'
                        ? 'NLe'
                        : latestVerifiedObservation.currencyCode,
                    )}
                  </Text>
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                    per {latestVerifiedObservation.unit} ({latestVerifiedObservation.currencyCode})
                  </Text>
                </View>
                <Badge
                  label={
                    latestVerifiedObservation.verificationStatus === 'VERIFIED'
                      ? 'Verified Market Price'
                      : 'Unverified Observation'
                  }
                  variant={
                    latestVerifiedObservation.verificationStatus === 'VERIFIED'
                      ? 'success'
                      : 'warning'
                  }
                />
              </View>

              <Divider spacingVertical={theme.spacing.sm} />

              <View style={{ gap: 6 }}>
                <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
                  Market: {latestVerifiedObservation.marketName} ({latestVerifiedObservation.districtName})
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  Observed: {formatShortDate(latestVerifiedObservation.observedAt)} • Source:{' '}
                  {latestVerifiedObservation.source}
                </Text>
              </View>
            </AppCard>
          ) : (
            <EmptyState
              iconName="pricetag-outline"
              title="Price information not available yet."
              description="No verified market observation has been recorded for this commodity yet. Prices are only displayed when genuine verified market observations exist."
            />
          )}
        </View>

        {/* C. Price Comparison across Markets & Districts */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Market & District Comparison"
            subtitle="Compares only observations with identical specifications and units"
          />

          {comparableGroups.comparable.length === 0 ? (
            <EmptyState
              iconName="git-compare-outline"
              title="Insufficient Market Comparison Data"
              description="Verified observations from multiple Sierra Leone markets are not yet available for this commodity. Missing district prices are never estimated or fabricated."
            />
          ) : (
            <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
              {comparableGroups.hasIncompatibleUnits ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.warning, marginBottom: theme.spacing.xs },
                  ]}
                >
                  Some observations with different units or specifications were excluded to keep
                  this comparison accurate.
                </Text>
              ) : null}

              {comparableGroups.comparable.map((obs, idx) => (
                <View key={obs.id}>
                  <View style={[styles.comparisonRow, { paddingVertical: theme.spacing.sm }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                        {obs.marketName}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                        {obs.districtName} • {formatShortDate(obs.observedAt)} • {obs.source}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                        {formatLeonePrice(obs.price, obs.currencyCode === 'SLE' ? 'NLe' : obs.currencyCode)}
                      </Text>
                      <Badge
                        label={obs.verificationStatus === 'VERIFIED' ? 'Verified' : 'Unverified'}
                        variant={obs.verificationStatus === 'VERIFIED' ? 'success' : 'warning'}
                        style={{ marginTop: 4 }}
                      />
                    </View>
                  </View>
                  {idx < comparableGroups.comparable.length - 1 ? (
                    <Divider spacingVertical={0} />
                  ) : null}
                </View>
              ))}
            </AppCard>
          )}
        </View>

        {/* D. Price History Preview */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Price History Preview"
            subtitle="Open Price Intelligence for full historical analysis and district comparison"
          />

          {onViewFullPriceHistory ? (
            <SecondaryButton
              label="View Full Price History"
              variant="subtle"
              onPress={onViewFullPriceHistory}
              leftIcon={<Ionicons name="stats-chart-outline" size={16} color={theme.colors.primary} />}
              testID="detail-view-full-history"
            />
          ) : null}

          {onViewPriceForecasts ? (
            <SecondaryButton
              label="View Price Forecasts"
              variant="subtle"
              onPress={onViewPriceForecasts}
              leftIcon={<Ionicons name="analytics-outline" size={16} color={theme.colors.accent} />}
              testID="detail-view-price-forecasts"
            />
          ) : null}

          <View style={[styles.granularityRow, { gap: theme.spacing.xs }]}>
            {GRANULARITY_TABS.map((tab) => {
              const active = granularity === tab.value;
              return (
                <Pressable
                  key={tab.value}
                  onPress={() => setGranularity(tab.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  testID={`history-tab-${tab.value}`}
                  style={[
                    styles.granularityChip,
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

          {filteredHistory.length === 0 ? (
            <EmptyState
              iconName="time-outline"
              title="Historical Observations Not Yet Available"
              description={`No verified ${granularity} historical observations exist yet for ${commodity.name}. Check back as more market observations are collected — advanced trend charts will arrive in Phase 5.`}
            />
          ) : (
            <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
              {filteredHistory.map((point, idx) => (
                <View key={point.id}>
                  <View style={[styles.comparisonRow, { paddingVertical: theme.spacing.sm }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                        {formatShortDate(point.date)}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                        {point.marketName} • {point.source}
                      </Text>
                    </View>
                    <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                      {formatLeonePrice(point.price, point.currencyCode === 'SLE' ? 'NLe' : point.currencyCode)}{' '}
                      / {point.unit}
                    </Text>
                  </View>
                  {idx < filteredHistory.length - 1 ? <Divider spacingVertical={0} /> : null}
                </View>
              ))}
            </AppCard>
          )}
        </View>

        {/* E. Price Information & Transparency */}
        <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
          <View style={styles.transparencyHeader}>
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color={theme.colors.primary}
              style={{ marginRight: theme.spacing.xs }}
            />
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Price Information & Transparency
            </Text>
          </View>
          <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
            {latestVerifiedObservation
              ? `This figure is an observed market price collected from ${latestVerifiedObservation.marketName} (${latestVerifiedObservation.districtName}) via ${latestVerifiedObservation.source} on ${formatShortDate(latestVerifiedObservation.observedAt)} and represents that specific market rather than a nationwide fixed price.`
              : 'Prices shown on this screen represent observed market prices only. Official government price announcements and future statistical price forecasts are always displayed separately.'}
          </Text>
          <Divider spacingVertical={theme.spacing.xxs} />
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Market prices may vary by location, product quality, quantity and date of observation.
          </Text>
        </AppCard>

        {/* F. Related Commodities */}
        {relatedCommodities.length > 0 ? (
          <View style={{ gap: theme.spacing.sm }}>
            <SectionHeader
              title="Related Commodities"
              subtitle={`Other essentials in ${category?.name ?? 'this category'}`}
            />
            <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
              {relatedCommodities.map((rel, idx) => (
                <View key={rel.commodity.id}>
                  <Pressable
                    onPress={() => onSelectRelated(rel.commodity.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${rel.commodity.name} details`}
                    testID={`related-commodity-${rel.commodity.id}`}
                    style={({ pressed }) => [
                      styles.relatedRow,
                      {
                        minHeight: theme.layout.minTouchTarget + 4,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}>
                        {rel.commodity.name}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                        Unit: {rel.commodity.unitOfMeasure} •{' '}
                        {rel.latestVerifiedObservation
                          ? formatLeonePrice(rel.latestVerifiedObservation.price)
                          : 'Price information not available yet.'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
                  </Pressable>
                  {idx < relatedCommodities.length - 1 ? <Divider spacingVertical={0} /> : null}
                </View>
              ))}
            </AppCard>
          </View>
        ) : null}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  heroIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flex: 1,
  },
  priceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  granularityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  granularityChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  transparencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  relatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 10,
  },
});
