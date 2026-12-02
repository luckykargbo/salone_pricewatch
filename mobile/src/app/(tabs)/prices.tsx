import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { CommodityCatalogueView } from '@/features/commodities/components/CommodityCatalogueView';
import { useCommodityCatalogue } from '@/features/commodities/useCommodityCatalogue';

export default function PricesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const initialCategory =
    typeof params.category === 'string' && params.category.trim().length > 0
      ? params.category.trim()
      : null;

  const catalogue = useCommodityCatalogue(initialCategory);

  const handleSelectCategory = useCallback(
    (categoryId: string | null) => {
      catalogue.setCategoryId(categoryId);
      router.setParams({ category: categoryId ?? '' });
    },
    [catalogue, router],
  );

  const handleClearAllFilters = useCallback(() => {
    catalogue.clearAllFilters();
    router.setParams({ category: '' });
  }, [catalogue, router]);

  const handleSelectCommodity = useCallback(
    (commodityId: string) => {
      router.push({
        pathname: '/prices/[commodityId]',
        params: { commodityId },
      });
    },
    [router],
  );

  const handleOpenPriceIntelligence = useCallback(() => {
    router.push('/prices/intelligence');
  }, [router]);

  return (
    <CommodityCatalogueView
      status={catalogue.status}
      errorMessage={catalogue.errorMessage}
      categories={catalogue.categories}
      allItemsCount={catalogue.allItems.length}
      items={catalogue.filteredItems}
      categoryCounts={catalogue.categoryCounts}
      meta={catalogue.meta}
      filters={catalogue.filters}
      activeFilterCount={catalogue.activeFilterCount}
      priceSortSkippedDueToUnits={catalogue.priceSortSkippedDueToUnits}
      isRefreshing={catalogue.isRefreshing}
      onChangeQuery={catalogue.setQuery}
      onSelectCategory={handleSelectCategory}
      onChangeOnlyVerified={catalogue.setOnlyVerified}
      onChangeOnlyWithPriceData={catalogue.setOnlyWithPriceData}
      onChangeDistrictCode={catalogue.setDistrictCode}
      onChangeSortBy={catalogue.setSortBy}
      onClearAllFilters={handleClearAllFilters}
      onSelectCommodity={handleSelectCommodity}
      onOpenPriceIntelligence={handleOpenPriceIntelligence}
      onRefresh={() => void catalogue.refresh()}
      onRetry={() => void catalogue.retry()}
    />
  );
}
