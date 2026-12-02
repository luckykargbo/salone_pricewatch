import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { PriceForecastsView } from '@/features/forecasts/components/PriceForecastsView';
import { usePriceForecast } from '@/features/forecasts/usePriceForecast';

export default function PriceForecastsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ commodityId?: string }>();
  const initialCommodityId =
    typeof params.commodityId === 'string' ? params.commodityId.trim() : undefined;

  const forecast = usePriceForecast(initialCommodityId);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/prices');
    }
  }, [router]);

  return (
    <PriceForecastsView
      status={forecast.status}
      commodityId={forecast.commodityId}
      horizonDays={forecast.horizonDays}
      record={forecast.record}
      errorMessage={forecast.errorMessage}
      onBack={handleBack}
      onSelectCommodity={forecast.setCommodityId}
      onSelectHorizon={forecast.setHorizonDays}
      onRetry={() => void forecast.retry()}
    />
  );
}
