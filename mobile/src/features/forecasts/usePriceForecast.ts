import { useCallback, useEffect, useState } from 'react';

import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import { fetchCommodityForecast } from '@/services/forecasts/forecastService';
import { CommodityForecastRecord, ForecastHorizonDays } from '@/types/forecasts';

export interface UsePriceForecastResult {
  commodityId: string;
  horizonDays: ForecastHorizonDays;
  status: 'loading' | 'ready' | 'error';
  record: CommodityForecastRecord | null;
  errorMessage: string | null;
  setCommodityId: (id: string) => void;
  setHorizonDays: (horizon: ForecastHorizonDays) => void;
  retry: () => Promise<void>;
}

const DEFAULT_COMMODITY_ID =
  CATALOGUE_COMMODITIES[0]?.id ?? 'local-parboiled-rice';

export function usePriceForecast(initialCommodityId?: string): UsePriceForecastResult {
  const validInitial =
    initialCommodityId && CATALOGUE_COMMODITIES.some((c) => c.id === initialCommodityId)
      ? initialCommodityId
      : DEFAULT_COMMODITY_ID;

  const [commodityId, setCommodityId] = useState<string>(validInitial);
  const [horizonDays, setHorizonDays] = useState<ForecastHorizonDays>(7);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [record, setRecord] = useState<CommodityForecastRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCommodityForecast(commodityId, horizonDays)
      .then((data) => {
        if (!active) return;
        setRecord(data);
        setErrorMessage(null);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load price forecasts right now.',
        );
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [commodityId, horizonDays, refreshTick]);

  const handleSelectCommodity = useCallback((nextId: string) => {
    setStatus('loading');
    setCommodityId(nextId);
  }, []);

  const handleSelectHorizon = useCallback((nextHorizon: ForecastHorizonDays) => {
    setStatus('loading');
    setHorizonDays(nextHorizon);
  }, []);

  const retry = useCallback(async () => {
    setStatus('loading');
    setRefreshTick((t) => t + 1);
  }, []);

  return {
    commodityId,
    horizonDays,
    status,
    record,
    errorMessage,
    setCommodityId: handleSelectCommodity,
    setHorizonDays: handleSelectHorizon,
    retry,
  };
}
