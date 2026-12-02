import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { ForecastChart } from '@/features/forecasts/components/ForecastChart';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import { useTheme } from '@/theme';
import {
  CommodityForecastRecord,
  FORECAST_MANDATORY_DISCLAIMER,
  ForecastHorizonDays,
} from '@/types/forecasts';

export interface PriceForecastsViewProps {
  status: 'loading' | 'ready' | 'error';
  commodityId: string;
  horizonDays: ForecastHorizonDays;
  record: CommodityForecastRecord | null;
  errorMessage: string | null;
  onBack: () => void;
  onSelectCommodity: (id: string) => void;
  onSelectHorizon: (horizon: ForecastHorizonDays) => void;
  onRetry: () => void;
}

const HORIZON_OPTIONS: readonly { value: ForecastHorizonDays; label: string }[] = [
  { value: 7, label: '7 Days' },
  { value: 14, label: '14 Days' },
  { value: 30, label: '30 Days' },
];

export const PriceForecastsView: React.FC<PriceForecastsViewProps> = ({
  status,
  commodityId,
  horizonDays,
  record,
  errorMessage,
  onBack,
  onSelectCommodity,
  onSelectHorizon,
  onRetry,
}) => {
  const theme = useTheme();
  const currencyLabel = record?.currency === 'SLE' ? 'NLe' : (record?.currency ?? 'NLe');

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Price Forecasts"
          subtitle="Explore data-driven estimates of possible future commodity prices."
          onBack={onBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {/* Commodity & Horizon Selectors */}
        <View style={{ gap: theme.spacing.sm }}>
          <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>
            Select Commodity
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: theme.spacing.xs }}
          >
            {CATALOGUE_COMMODITIES.slice(0, 10).map((item) => {
              const selected = item.id === commodityId;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectCommodity(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  testID={`forecast-commodity-${item.id}`}
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                        fontWeight: theme.fontWeights.semibold,
                      },
                    ]}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.horizonRow, { gap: theme.spacing.xs }]}>
            {HORIZON_OPTIONS.map((opt) => {
              const selected = opt.value === horizonDays;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => onSelectHorizon(opt.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  testID={`forecast-horizon-${opt.value}`}
                  style={[
                    styles.horizonChip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
                      borderColor: selected ? theme.colors.accent : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                        fontWeight: theme.fontWeights.semibold,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {status === 'loading' ? (
          <LoadingIndicator message="Loading backend price forecast..." />
        ) : status === 'error' || !record ? (
          <ErrorState
            title="Unable to Load Price Forecast"
            description={errorMessage ?? 'Could not connect to the forecasting service.'}
            onRetry={onRetry}
          />
        ) : (
          <>
            {/* A. Forecast Overview */}
            <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
              <View style={styles.overviewHeader}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[theme.typography.titleMedium, { color: theme.colors.textPrimary }]}>
                    {record.commodityName}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Unit: {record.measurementUnit} • Horizon: {record.horizonDays} days
                  </Text>
                </View>
                <Badge
                  label={
                    record.availabilityStatus === 'FORECAST_AVAILABLE'
                      ? 'Forecast Available'
                      : 'Forecast Unavailable'
                  }
                  variant={
                    record.availabilityStatus === 'FORECAST_AVAILABLE' ? 'primary' : 'warning'
                  }
                />
              </View>

              <Divider spacingVertical={theme.spacing.xxs} />

              <View style={styles.metaGrid}>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Latest Observed Price
                  </Text>
                  <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                    {record.latestObservedPrice !== null
                      ? formatLeonePrice(record.latestObservedPrice, currencyLabel)
                      : 'Not available'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Selected Model
                  </Text>
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
                    {record.model ? record.model.modelName : 'None (insufficient data)'}
                  </Text>
                </View>
              </View>

              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {record.dataCoverageSummary}
                {record.forecastGeneratedAt
                  ? ` • Generated ${formatShortDate(record.forecastGeneratedAt)}`
                  : ''}
              </Text>
            </AppCard>

            {/* B & C. Chart + Summary OR Honest Unavailable State */}
            {record.availabilityStatus !== 'FORECAST_AVAILABLE' ||
            record.forecastPoints.length === 0 ? (
              <EmptyState
                iconName="analytics-outline"
                title="Forecast Unavailable"
                description={record.availabilityReason}
              />
            ) : (
              <>
                <View style={{ gap: theme.spacing.sm }}>
                  <SectionHeader
                    title="Observed vs Statistical Forecast"
                    subtitle="Solid line shows verified market prices; dashed line shows backend estimates"
                  />
                  <AppCard variant="outlined">
                    <ForecastChart
                      historicalPoints={record.historicalPoints}
                      forecastPoints={record.forecastPoints}
                      currency={record.currency}
                      uncertaintyAvailable={record.uncertaintyAvailable}
                    />
                  </AppCard>
                </View>

                <View style={{ gap: theme.spacing.sm }}>
                  <SectionHeader
                    title="Forecast Summary"
                    subtitle="Estimated future values and empirical uncertainty bounds"
                  />
                  <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
                    {record.forecastPoints.map((pt, idx) => (
                      <View key={pt.targetDate}>
                        <View style={styles.summaryRow}>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                theme.typography.bodyMedium,
                                { color: theme.colors.textPrimary },
                              ]}
                            >
                              {pt.targetDate}
                            </Text>
                            {record.uncertaintyAvailable &&
                            pt.lowerBound !== null &&
                            pt.upperBound !== null ? (
                              <Text
                                style={[
                                  theme.typography.caption,
                                  { color: theme.colors.textSecondary },
                                ]}
                              >
                                Range: {formatLeonePrice(pt.lowerBound, currencyLabel)} –{' '}
                                {formatLeonePrice(pt.upperBound, currencyLabel)}
                              </Text>
                            ) : (
                              <Text
                                style={[
                                  theme.typography.caption,
                                  { color: theme.colors.textMuted },
                                ]}
                              >
                                Point estimate only
                              </Text>
                            )}
                          </View>
                          <Text
                            style={[theme.typography.subtitle, { color: theme.colors.accent }]}
                          >
                            {formatLeonePrice(pt.predictedPrice, currencyLabel)}
                          </Text>
                        </View>
                        {idx < record.forecastPoints.length - 1 ? (
                          <Divider spacingVertical={theme.spacing.xxs} />
                        ) : null}
                      </View>
                    ))}

                    {record.model ? (
                      <>
                        <Divider spacingVertical={theme.spacing.xs} />
                        <Text
                          style={[
                            theme.typography.caption,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          Validation metrics ({record.model.metrics.validationSampleSize} holdout
                          points): MAE {record.model.metrics.mae} • RMSE {record.model.metrics.rmse}
                          {record.model.metrics.smape !== null
                            ? ` • sMAPE ${record.model.metrics.smape}%`
                            : ''}
                        </Text>
                      </>
                    ) : null}
                  </AppCard>
                </View>
              </>
            )}

            {/* D. Mandatory Limitations & Uncertainty Disclaimer */}
            <View testID="forecast-mandatory-disclaimer">
              <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
                <View style={styles.disclaimerHeader}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={theme.colors.primary}
                  />
                  <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                    Important Forecast Notice & Limitations
                  </Text>
                </View>
                <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
                  {record.disclaimer || FORECAST_MANDATORY_DISCLAIMER}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {record.uncertaintyNote}
                </Text>
              </AppCard>
            </View>

            {/* E. Plain-Language Forecast Explanations */}
            <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.label, { color: theme.colors.textPrimary }]}>
                How Forecasts Work
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                • Observed market prices come from verified field records in Sierra Leone markets.
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                • Statistical forecasts are generated on the Salone PriceWatch server only when
                sufficient chronological history exists.
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                • Official government price announcements are published separately in the Public
                Information Centre and are never replaced by forecasts.
              </Text>
            </AppCard>
          </>
        )}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  horizonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  horizonChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
