import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppHeader,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingIndicator,
  SearchInput,
} from '@/components';
import { useTheme } from '@/theme';
import {
  CatalogueCategory,
  CatalogueFetchMeta,
  CatalogueFilterState,
  CatalogueSortOption,
  CommodityCatalogueItem,
} from '@/types/commodities';

import { CacheNoticeBanner } from './CacheNoticeBanner';
import { CategoryChipBar } from './CategoryChipBar';
import { CommodityCard } from './CommodityCard';
import { FilterSortBar } from './FilterSortBar';

export interface CommodityCatalogueViewProps {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  categories: readonly CatalogueCategory[];
  allItemsCount: number;
  items: readonly CommodityCatalogueItem[];
  categoryCounts: Record<string, number>;
  meta: CatalogueFetchMeta | null;
  filters: CatalogueFilterState;
  activeFilterCount: number;
  priceSortSkippedDueToUnits: boolean;
  isRefreshing: boolean;
  onChangeQuery: (query: string) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onChangeOnlyVerified: (value: boolean) => void;
  onChangeOnlyWithPriceData: (value: boolean) => void;
  onChangeDistrictCode: (districtCode: string | null) => void;
  onChangeSortBy: (sortBy: CatalogueSortOption) => void;
  onClearAllFilters: () => void;
  onSelectCommodity: (commodityId: string) => void;
  onOpenPriceIntelligence?: () => void;
  onRefresh: () => void;
  onRetry: () => void;
}

export const CommodityCatalogueView: React.FC<CommodityCatalogueViewProps> = ({
  status,
  errorMessage,
  categories,
  allItemsCount,
  items,
  categoryCounts,
  meta,
  filters,
  activeFilterCount,
  priceSortSkippedDueToUnits,
  isRefreshing,
  onChangeQuery,
  onSelectCategory,
  onChangeOnlyVerified,
  onChangeOnlyWithPriceData,
  onChangeDistrictCode,
  onChangeSortBy,
  onClearAllFilters,
  onSelectCommodity,
  onOpenPriceIntelligence,
  onRefresh,
  onRetry,
}) => {
  const theme = useTheme();
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const hasFiltersOrSearch = filters.query.trim().length > 0 || activeFilterCount > 0;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <AppHeader
        title="Essential Commodities"
        subtitle="Explore essential goods and understand their prices across Sierra Leone."
        showBrandAccent
        rightAction={
          onOpenPriceIntelligence ? (
            <IconButton
              icon={<Ionicons name="stats-chart-outline" size={20} color={theme.colors.primary} />}
              onPress={onOpenPriceIntelligence}
              accessibilityLabel="Open Price Intelligence"
              variant="subtle"
              testID="catalogue-open-intelligence"
            />
          ) : undefined
        }
      />

      {status === 'loading' ? (
        <LoadingIndicator fullScreen message="Loading essential commodities..." />
      ) : status === 'error' ? (
        <View
          style={[
            styles.centeredBlock,
            { paddingHorizontal: theme.layout.screenPaddingHorizontal },
          ]}
        >
          <ErrorState
            title="Unable to Load Commodity Catalogue"
            description={
              errorMessage ?? 'Could not load the commodity catalogue. Please try again.'
            }
            onRetry={onRetry}
          />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.commodity.id}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingVertical: theme.spacing.md,
              paddingBottom: theme.spacing['2xl'],
              gap: theme.spacing.sm,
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
          ListHeaderComponent={
            <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.xs }}>
              <CacheNoticeBanner meta={meta} />

              <SearchInput
                value={filters.query}
                onChangeText={onChangeQuery}
                placeholder="Search rice, palm oil, petrol, cement, bonga..."
                accessibilityLabel="Search essential commodities"
                testID="catalogue-search-input"
              />

              <CategoryChipBar
                categories={categories}
                selectedCategoryId={filters.categoryId}
                categoryCounts={categoryCounts}
                totalCount={allItemsCount}
                onSelectCategory={onSelectCategory}
              />

              <FilterSortBar
                filters={filters}
                activeFilterCount={activeFilterCount}
                resultCount={items.length}
                priceSortSkippedDueToUnits={priceSortSkippedDueToUnits}
                onChangeOnlyVerified={onChangeOnlyVerified}
                onChangeOnlyWithPriceData={onChangeOnlyWithPriceData}
                onChangeDistrictCode={onChangeDistrictCode}
                onChangeSortBy={onChangeSortBy}
                onClearAllFilters={onClearAllFilters}
              />
            </View>
          }
          renderItem={({ item }) => (
            <CommodityCard
              item={item}
              category={categoryMap.get(item.commodity.categoryId) ?? null}
              onPress={() => onSelectCommodity(item.commodity.id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              iconName={hasFiltersOrSearch ? 'search-outline' : 'pricetag-outline'}
              title={
                hasFiltersOrSearch
                  ? 'No Matching Commodities Found'
                  : 'No Commodities Available Yet'
              }
              description={
                hasFiltersOrSearch
                  ? 'Try adjusting your search spelling, category, or active filters to see available essential commodities.'
                  : 'Essential commodities will appear here as soon as the catalogue is populated.'
              }
              actionLabel={hasFiltersOrSearch ? 'Clear All Filters' : undefined}
              onAction={hasFiltersOrSearch ? onClearAllFilters : undefined}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centeredBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  listContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
