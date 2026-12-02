import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  EmptyState,
  IconButton,
  SearchInput,
  SectionHeader,
} from '@/components';
import { CATALOGUE_CATEGORIES, CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import { DISTRICTS, getDistrict } from '@/data/districts';
import { formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { CatalogueCommodity } from '@/types/commodities';
import {
  AnalysisPeriod,
  CustomDateRange,
  DataTransparencySummary,
  DistrictComparisonEntry,
  IntelligenceFetchMeta,
  MarketComparisonResult,
  MarketComparisonSort,
  PriceObservationRecord,
  PriceStatisticsResult,
  PriceTrendInsight,
} from '@/types/intelligence';

import { DistrictComparisonSection } from './DistrictComparisonSection';
import { HistoricalPriceChart } from './HistoricalPriceChart';
import { InsightsAndTransparency } from './InsightsAndTransparency';
import { MarketComparisonSection } from './MarketComparisonSection';
import { PriceStatisticsGrid } from './PriceStatisticsGrid';

export interface PriceIntelligenceViewProps {
  selectedCommodity: CatalogueCommodity | null;
  selectedCategoryName: string | null;
  districtId: string | null;
  marketId: string | null;
  period: AnalysisPeriod;
  customRange: CustomDateRange;
  customDateError: string | null;
  verifiedOnly: boolean;
  marketSort: MarketComparisonSort;
  status: 'idle' | 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  isRefreshing: boolean;
  meta: IntelligenceFetchMeta | null;
  comparableObservations: readonly PriceObservationRecord[];
  availableMarkets: readonly { id: string; name: string; districtId: string }[];
  statistics: PriceStatisticsResult | null;
  marketComparison: MarketComparisonResult;
  districtComparison: readonly DistrictComparisonEntry[];
  insights: readonly PriceTrendInsight[];
  transparency: DataTransparencySummary | null;
  periodLabel: string;
  onBack: () => void;
  onSelectCommodity: (commodityId: string | null) => void;
  onSelectDistrict: (districtId: string | null) => void;
  onSelectMarket: (marketId: string | null) => void;
  onSelectPeriod: (period: AnalysisPeriod) => void;
  onChangeCustomRange: (range: CustomDateRange) => void;
  onToggleVerifiedOnly: (value: boolean) => void;
  onChangeMarketSort: (sort: MarketComparisonSort) => void;
  onRefresh: () => void;
  onRetry: () => void;
  onShareSummary: () => void;
  onExportCsv: () => void;
}

const PERIOD_OPTIONS: readonly { value: AnalysisPeriod; label: string }[] = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '12m', label: '12M' },
  { value: 'all', label: 'All' },
  { value: 'custom', label: 'Custom' },
];

export const PriceIntelligenceView: React.FC<PriceIntelligenceViewProps> = ({
  selectedCommodity,
  selectedCategoryName,
  districtId,
  marketId,
  period,
  customRange,
  customDateError,
  verifiedOnly,
  marketSort,
  status,
  errorMessage,
  isRefreshing,
  meta,
  comparableObservations,
  availableMarkets,
  statistics,
  marketComparison,
  districtComparison,
  insights,
  transparency,
  periodLabel,
  onBack,
  onSelectCommodity,
  onSelectDistrict,
  onSelectMarket,
  onSelectPeriod,
  onChangeCustomRange,
  onToggleVerifiedOnly,
  onChangeMarketSort,
  onRefresh,
  onRetry,
  onShareSummary,
  onExportCsv,
}) => {
  const theme = useTheme();
  const [commodityModalVisible, setCommodityModalVisible] = useState(false);
  const [commodityQuery, setCommodityQuery] = useState('');
  const [modalCategoryId, setModalCategoryId] = useState<string | null>(null);

  const selectedDistrictName = getDistrict(districtId)?.name ?? null;

  const filteredModalCommodities = useMemo(() => {
    const q = commodityQuery.trim().toLowerCase();
    return CATALOGUE_COMMODITIES.filter((c) => {
      if (modalCategoryId && c.categoryId !== modalCategoryId) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.alternativeNames.some((alt) => alt.toLowerCase().includes(q))
      );
    });
  }, [commodityQuery, modalCategoryId]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <AppHeader
        title="Price Intelligence"
        subtitle="Understand price movements and compare essential commodities across Sierra Leone."
        onBack={onBack}
        showBrandAccent
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: theme.layout.screenPaddingHorizontal,
            paddingVertical: theme.spacing.md,
            paddingBottom: theme.spacing['2xl'],
            gap: theme.spacing.lg,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Offline / Cache banner */}
        {meta?.isCached ? (
          <View
            testID="intelligence-cache-banner"
            style={[
              styles.noticeBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.md,
                padding: theme.spacing.sm,
              },
            ]}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={18}
              color={theme.colors.warning}
              style={{ marginRight: theme.spacing.xs }}
            />
            <Text style={[theme.typography.caption, { color: theme.colors.warning, flex: 1 }]}>
              Showing cached analysis (offline). Last updated: {formatShortDate(meta.lastUpdatedAt)}.
              Cached prices are not real-time observations.
            </Text>
          </View>
        ) : null}

        {/* A. Commodity Selection */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Selected Commodity"
            rightElement={
              selectedCommodity ? (
                <Pressable
                  onPress={() => onSelectCommodity(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Clear commodity selection"
                  testID="intelligence-clear-commodity"
                  hitSlop={8}
                >
                  <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>Clear</Text>
                </Pressable>
              ) : undefined
            }
          />
          <AppCard
            variant="elevated"
            onPress={() => setCommodityModalVisible(true)}
            accessibilityLabel={
              selectedCommodity
                ? `Change commodity. Selected: ${selectedCommodity.name}`
                : 'Select a commodity to analyze'
            }
          >
            <View style={styles.selectorRow} testID="intelligence-commodity-trigger">
              <View style={{ flex: 1 }}>
                {selectedCommodity ? (
                  <>
                    <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                      {selectedCommodity.name}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.secondary }]}>
                      {selectedCategoryName ?? 'Essential Good'} • Unit:{' '}
                      {selectedCommodity.unitOfMeasure}
                    </Text>
                    <Text
                      style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 2 }]}
                      numberOfLines={1}
                    >
                      {selectedCommodity.specification}
                    </Text>
                  </>
                ) : (
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.textSecondary }]}>
                    Tap to select an essential commodity...
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-down" size={20} color={theme.colors.primary} />
            </View>
          </AppCard>
        </View>

        {!selectedCommodity ? (
          <EmptyState
            iconName="analytics-outline"
            title="Select a Commodity"
            description="Choose an essential commodity above to view historical market observations, statistics, and market comparisons."
            actionLabel="Choose Commodity"
            onAction={() => setCommodityModalVisible(true)}
          />
        ) : (
          <>
            {/* B. Location Selection (All / District / Market) */}
            <View style={{ gap: theme.spacing.xs }}>
              <SectionHeader
                title="Location Scope"
                subtitle={
                  selectedDistrictName
                    ? `Filtered to ${selectedDistrictName}`
                    : 'All available Sierra Leone markets'
                }
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: theme.spacing.xs }}
              >
                <Pressable
                  onPress={() => onSelectDistrict(null)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: districtId === null }}
                  style={[
                    styles.pill,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor:
                        districtId === null ? theme.colors.primary : theme.colors.surface,
                      borderColor:
                        districtId === null ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color:
                          districtId === null
                            ? theme.colors.textOnPrimary
                            : theme.colors.textPrimary,
                      },
                    ]}
                  >
                    All Markets
                  </Text>
                </Pressable>
                {DISTRICTS.map((d) => {
                  const active = districtId === d.code;
                  return (
                    <Pressable
                      key={d.code}
                      onPress={() => onSelectDistrict(active ? null : d.code)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      testID={`intelligence-district-${d.code}`}
                      style={[
                        styles.pill,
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
                          },
                        ]}
                      >
                        {d.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {availableMarkets.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: theme.spacing.xs, marginTop: 4 }}
                >
                  <Pressable
                    onPress={() => onSelectMarket(null)}
                    style={[
                      styles.pill,
                      {
                        borderRadius: theme.radius.full,
                        backgroundColor:
                          marketId === null ? theme.colors.secondary : theme.colors.surface,
                        borderColor:
                          marketId === null ? theme.colors.secondary : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        {
                          color:
                            marketId === null
                              ? theme.colors.textOnSecondary
                              : theme.colors.textPrimary,
                        },
                      ]}
                    >
                      All Observed Markets
                    </Text>
                  </Pressable>
                  {availableMarkets.map((m) => {
                    const active = marketId === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => onSelectMarket(active ? null : m.id)}
                        style={[
                          styles.pill,
                          {
                            borderRadius: theme.radius.full,
                            backgroundColor: active ? theme.colors.secondary : theme.colors.surface,
                            borderColor: active ? theme.colors.secondary : theme.colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            theme.typography.caption,
                            {
                              color: active
                                ? theme.colors.textOnSecondary
                                : theme.colors.textPrimary,
                            },
                          ]}
                        >
                          {m.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}
            </View>

            {/* C. Analysis Period & Verification Filter */}
            <View style={{ gap: theme.spacing.xs }}>
              <View style={styles.periodHeader}>
                <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                  Analysis Period
                </Text>
                <Pressable
                  onPress={() => onToggleVerifiedOnly(!verifiedOnly)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: verifiedOnly }}
                  testID="intelligence-verified-toggle"
                  style={styles.verifiedToggle}
                >
                  <Ionicons
                    name={verifiedOnly ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={verifiedOnly ? theme.colors.success : theme.colors.textMuted}
                  />
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginLeft: 4 },
                    ]}
                  >
                    Verified only
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: theme.spacing.xs }}
              >
                {PERIOD_OPTIONS.map((opt) => {
                  const active = period === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => onSelectPeriod(opt.value)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      testID={`period-option-${opt.value}`}
                      style={[
                        styles.pill,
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
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {period === 'custom' ? (
                <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
                  <View style={[styles.dateInputRow, { gap: theme.spacing.xs }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        Start (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        value={customRange.startDate}
                        onChangeText={(startDate) =>
                          onChangeCustomRange({ ...customRange, startDate })
                        }
                        placeholder="2026-01-01"
                        placeholderTextColor={theme.colors.textMuted}
                        accessibilityLabel="Custom start date"
                        testID="custom-start-date"
                        style={[
                          styles.dateInput,
                          {
                            borderColor: theme.colors.border,
                            borderRadius: theme.radius.sm,
                            color: theme.colors.textPrimary,
                          },
                        ]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        End (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        value={customRange.endDate}
                        onChangeText={(endDate) =>
                          onChangeCustomRange({ ...customRange, endDate })
                        }
                        placeholder="2026-12-01"
                        placeholderTextColor={theme.colors.textMuted}
                        accessibilityLabel="Custom end date"
                        testID="custom-end-date"
                        style={[
                          styles.dateInput,
                          {
                            borderColor: theme.colors.border,
                            borderRadius: theme.radius.sm,
                            color: theme.colors.textPrimary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  {customDateError ? (
                    <Text
                      testID="custom-date-error"
                      style={[theme.typography.caption, { color: theme.colors.danger }]}
                    >
                      {customDateError}
                    </Text>
                  ) : null}
                </AppCard>
              ) : null}
            </View>

            {/* Chart */}
            <HistoricalPriceChart
              observations={comparableObservations}
              unit={selectedCommodity.unitOfMeasure}
              periodLabel={periodLabel}
              status={status}
              errorMessage={errorMessage}
              onRetry={onRetry}
            />

            {/* Statistics */}
            {statistics ? (
              <PriceStatisticsGrid stats={statistics} periodLabel={periodLabel} />
            ) : null}

            {/* Market Comparison */}
            <MarketComparisonSection
              comparison={marketComparison}
              sortBy={marketSort}
              onChangeSort={onChangeMarketSort}
            />

            {/* District Comparison */}
            <DistrictComparisonSection
              entries={districtComparison}
              selectedDistrictId={districtId}
              onSelectDistrict={onSelectDistrict}
            />

            {/* Insights, Export & Transparency */}
            <InsightsAndTransparency
              insights={insights}
              transparency={transparency}
              canExportCsv={comparableObservations.length > 0}
              onShareSummary={onShareSummary}
              onExportCsv={onExportCsv}
            />
          </>
        )}
      </ScrollView>

      {/* Searchable Commodity Picker Modal */}
      <Modal
        visible={commodityModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCommodityModalVisible(false)}
      >
        <SafeAreaView
          style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
          edges={['top', 'bottom', 'left', 'right']}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.divider,
                paddingHorizontal: theme.layout.screenPaddingHorizontal,
                paddingVertical: theme.spacing.sm,
              },
            ]}
          >
            <Text style={[theme.typography.h3, { color: theme.colors.primary, flex: 1 }]}>
              Select Commodity
            </Text>
            <IconButton
              icon={<Ionicons name="close" size={22} color={theme.colors.primary} />}
              onPress={() => setCommodityModalVisible(false)}
              accessibilityLabel="Close commodity selector"
            />
          </View>

          <View
            style={{
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingTop: theme.spacing.md,
              gap: theme.spacing.xs,
            }}
          >
            <SearchInput
              value={commodityQuery}
              onChangeText={setCommodityQuery}
              placeholder="Search commodity name or Krio spelling..."
              accessibilityLabel="Search commodities for analysis"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.xs, paddingVertical: 4 }}
            >
              <Pressable
                onPress={() => setModalCategoryId(null)}
                style={[
                  styles.pill,
                  {
                    borderRadius: theme.radius.full,
                    backgroundColor:
                      modalCategoryId === null ? theme.colors.primary : theme.colors.surface,
                    borderColor:
                      modalCategoryId === null ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color:
                        modalCategoryId === null
                          ? theme.colors.textOnPrimary
                          : theme.colors.textPrimary,
                    },
                  ]}
                >
                  All Categories
                </Text>
              </Pressable>
              {CATALOGUE_CATEGORIES.map((cat) => {
                const active = modalCategoryId === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setModalCategoryId(active ? null : cat.id)}
                    style={[
                      styles.pill,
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
                        { color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: theme.layout.screenPaddingHorizontal,
            }}
          >
            <AppCard variant="outlined" style={{ padding: 0, overflow: 'hidden' }}>
              {filteredModalCommodities.map((c, idx) => {
                const isSelected = selectedCommodity?.id === c.id;
                return (
                  <View key={c.id}>
                    <Pressable
                      onPress={() => {
                        onSelectCommodity(c.id);
                        setCommodityModalVisible(false);
                        setCommodityQuery('');
                      }}
                      style={[
                        styles.modalItem,
                        {
                          minHeight: theme.layout.minTouchTarget + 6,
                          paddingHorizontal: theme.spacing.md,
                          backgroundColor: isSelected
                            ? theme.colors.primarySoft
                            : theme.colors.surface,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}>
                          {c.name}
                        </Text>
                        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                          Unit: {c.unitOfMeasure} • {c.specification}
                        </Text>
                      </View>
                      {isSelected ? (
                        <Badge label="Selected" variant="primary" />
                      ) : null}
                    </Pressable>
                    {idx < filteredModalCommodities.length - 1 ? <Divider spacingVertical={0} /> : null}
                  </View>
                );
              })}
            </AppCard>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pill: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verifiedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  dateInputRow: {
    flexDirection: 'row',
  },
  dateInput: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
    fontSize: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 10,
  },
});
