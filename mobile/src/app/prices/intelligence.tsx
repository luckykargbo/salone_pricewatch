import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Share } from 'react-native';

import { PriceIntelligenceView } from '@/features/intelligence/components/PriceIntelligenceView';
import { usePriceIntelligence } from '@/features/intelligence/usePriceIntelligence';

export default function PriceIntelligenceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ commodityId?: string }>();
  const initialCommodityId =
    typeof params.commodityId === 'string' && params.commodityId.trim().length > 0
      ? params.commodityId.trim()
      : null;

  const intel = usePriceIntelligence(initialCommodityId);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/prices');
    }
  }, [router]);

  const handleShareSummary = useCallback(() => {
    const message = intel.getShareSummary();
    if (!message) return;
    void Share.share({
      title: `Salone PriceWatch — ${intel.selectedCommodity?.name ?? 'Price Summary'}`,
      message,
    });
  }, [intel]);

  const handleExportCsv = useCallback(() => {
    const csv = intel.getCsvExport();
    if (!csv) return;
    void Share.share({
      title: `Salone PriceWatch CSV — ${intel.selectedCommodity?.name ?? 'Historical Prices'}`,
      message: csv,
    });
  }, [intel]);

  return (
    <PriceIntelligenceView
      selectedCommodity={intel.selectedCommodity}
      selectedCategoryName={intel.selectedCategoryName}
      districtId={intel.districtId}
      marketId={intel.marketId}
      period={intel.period}
      customRange={intel.customRange}
      customDateError={intel.customDateError}
      verifiedOnly={intel.verifiedOnly}
      marketSort={intel.marketSort}
      status={intel.status}
      errorMessage={intel.errorMessage}
      isRefreshing={intel.isRefreshing}
      meta={intel.meta}
      comparableObservations={intel.comparableObservations}
      availableMarkets={intel.availableMarkets}
      statistics={intel.statistics}
      marketComparison={intel.marketComparison}
      districtComparison={intel.districtComparison}
      insights={intel.insights}
      transparency={intel.transparency}
      periodLabel={intel.periodLabel}
      onBack={handleBack}
      onSelectCommodity={intel.setCommodityId}
      onSelectDistrict={intel.setDistrictId}
      onSelectMarket={intel.setMarketId}
      onSelectPeriod={intel.setPeriod}
      onChangeCustomRange={intel.setCustomRange}
      onToggleVerifiedOnly={intel.setVerifiedOnly}
      onChangeMarketSort={intel.setMarketSort}
      onRefresh={() => void intel.refresh()}
      onRetry={intel.retry}
      onShareSummary={handleShareSummary}
      onExportCsv={handleExportCsv}
    />
  );
}
