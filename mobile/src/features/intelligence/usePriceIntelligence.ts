import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  CATALOGUE_COMMODITIES,
  getCategoryById,
} from '@/data/commodityCatalogue';
import {
  buildDataTransparencySummary,
  buildDistrictComparison,
  buildHistoricalCsv,
  buildMarketComparison,
  buildShareSummaryText,
  computePriceStatistics,
  filterObservations,
  generateTrendInsights,
  getPeriodLabel,
  validateCustomDateRange,
} from '@/services/intelligence/priceAnalytics';
import {
  defaultPriceIntelligenceRepository,
  PriceIntelligenceRepository,
} from '@/services/intelligence/priceIntelligenceService';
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

export interface UsePriceIntelligenceResult {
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
  rawObservations: PriceObservationRecord[];
  comparableObservations: PriceObservationRecord[];
  availableMarkets: { id: string; name: string; districtId: string }[];
  statistics: PriceStatisticsResult | null;
  marketComparison: MarketComparisonResult;
  districtComparison: DistrictComparisonEntry[];
  insights: PriceTrendInsight[];
  transparency: DataTransparencySummary | null;
  periodLabel: string;
  setCommodityId: (id: string | null) => void;
  setDistrictId: (id: string | null) => void;
  setMarketId: (id: string | null) => void;
  setPeriod: (period: AnalysisPeriod) => void;
  setCustomRange: (range: CustomDateRange) => void;
  setVerifiedOnly: (verifiedOnly: boolean) => void;
  setMarketSort: (sort: MarketComparisonSort) => void;
  refresh: () => Promise<void>;
  retry: () => void;
  getCsvExport: () => string;
  getShareSummary: () => string;
}

const DEFAULT_CUSTOM_RANGE: CustomDateRange = {
  startDate: '',
  endDate: '',
};

export function usePriceIntelligence(
  initialCommodityId: string | null = null,
  repository: PriceIntelligenceRepository = defaultPriceIntelligenceRepository,
): UsePriceIntelligenceResult {
  const defaultId =
    initialCommodityId && CATALOGUE_COMMODITIES.some((c) => c.id === initialCommodityId)
      ? initialCommodityId
      : CATALOGUE_COMMODITIES[0]?.id ?? null;

  const [commodityId, setCommodityIdState] = useState<string | null>(defaultId);
  const [trackedInitialId, setTrackedInitialId] = useState<string | null>(initialCommodityId);

  if (trackedInitialId !== initialCommodityId) {
    setTrackedInitialId(initialCommodityId);
    if (initialCommodityId && CATALOGUE_COMMODITIES.some((c) => c.id === initialCommodityId)) {
      setCommodityIdState(initialCommodityId);
    }
  }

  const [districtId, setDistrictIdState] = useState<string | null>(null);
  const [marketId, setMarketId] = useState<string | null>(null);
  const [period, setPeriod] = useState<AnalysisPeriod>('30d');
  const [customRange, setCustomRange] = useState<CustomDateRange>(DEFAULT_CUSTOM_RANGE);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [marketSort, setMarketSort] = useState<MarketComparisonSort>('lowest');

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    defaultId ? 'loading' : 'idle',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rawObservations, setRawObservations] = useState<PriceObservationRecord[]>([]);
  const [meta, setMeta] = useState<IntelligenceFetchMeta | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const selectedCommodity = useMemo(
    () => CATALOGUE_COMMODITIES.find((c) => c.id === commodityId) ?? null,
    [commodityId],
  );

  const selectedCategoryName = useMemo(
    () => getCategoryById(selectedCommodity?.categoryId)?.name ?? null,
    [selectedCommodity],
  );

  const customDateError = useMemo(
    () => (period === 'custom' ? validateCustomDateRange(customRange) : null),
    [period, customRange],
  );

  const periodLabel = useMemo(() => getPeriodLabel(period, customRange), [period, customRange]);

  useEffect(() => {
    if (!commodityId) return;
    if (period === 'custom' && customDateError) return;

    let active = true;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    repository
      .fetchHistory({
        commodityId,
        period,
        districtId,
        marketId,
        customRange: period === 'custom' ? customRange : undefined,
        signal: controller?.signal,
      })
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setRawObservations(result.data.observations);
          setMeta(result.data.meta);
          setErrorMessage(null);
          setStatus('ready');
        } else {
          setErrorMessage(result.message);
          setStatus('error');
        }
      });

    return () => {
      active = false;
      controller?.abort();
    };
  }, [commodityId, period, districtId, marketId, customRange, customDateError, repository, reloadToken]);

  const setCommodityId = useCallback((id: string | null) => {
    setCommodityIdState(id);
    setMarketId(null);
    setRawObservations([]);
    setStatus(id ? 'loading' : 'idle');
  }, []);

  const setDistrictId = useCallback((id: string | null) => {
    setDistrictIdState(id);
    setMarketId(null);
  }, []);

  const { comparable: comparableObservations, excludedCount } = useMemo(() => {
    if (!selectedCommodity) {
      return { comparable: [], excludedCount: 0, dateError: null };
    }
    return filterObservations(rawObservations, {
      referenceUnit: selectedCommodity.unitOfMeasure,
      referenceSpecification: selectedCommodity.specification,
      currencyCode: 'SLE',
      verifiedOnly,
      districtId,
      marketId,
      period,
      customRange: period === 'custom' ? customRange : undefined,
    });
  }, [selectedCommodity, rawObservations, verifiedOnly, districtId, marketId, period, customRange]);

  const availableMarkets = useMemo(() => {
    const map = new Map<string, { id: string; name: string; districtId: string }>();
    for (const obs of rawObservations) {
      if (districtId && obs.districtId !== districtId) continue;
      if (!map.has(obs.marketId)) {
        map.set(obs.marketId, { id: obs.marketId, name: obs.marketName, districtId: obs.districtId });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [rawObservations, districtId]);

  const statistics = useMemo(() => {
    if (!selectedCommodity) return null;
    return computePriceStatistics(
      comparableObservations,
      excludedCount,
      selectedCommodity.unitOfMeasure,
      selectedCommodity.specification,
      'SLE',
    );
  }, [selectedCommodity, comparableObservations, excludedCount]);

  const marketComparison = useMemo(() => {
    if (!selectedCommodity) {
      return { entries: [], excludedIncompatibleCount: 0, hasMixedObservationDates: false };
    }
    return buildMarketComparison(
      rawObservations,
      selectedCommodity.unitOfMeasure,
      selectedCommodity.specification,
      'SLE',
      marketSort,
      districtId,
    );
  }, [selectedCommodity, rawObservations, marketSort, districtId]);

  const districtComparison = useMemo(
    () =>
      buildDistrictComparison(
        comparableObservations.filter((r) => r.verificationStatus === 'VERIFIED'),
      ),
    [comparableObservations],
  );

  const insights = useMemo(() => {
    if (!statistics) return [];
    return generateTrendInsights(statistics, marketComparison, districtComparison, periodLabel);
  }, [statistics, marketComparison, districtComparison, periodLabel]);

  const transparency = useMemo(() => {
    if (!selectedCommodity) return null;
    return buildDataTransparencySummary(rawObservations, periodLabel, meta?.lastUpdatedAt ?? null);
  }, [selectedCommodity, rawObservations, periodLabel, meta]);

  const refresh = useCallback(async () => {
    if (!commodityId) return;
    setIsRefreshing(true);
    const result = await repository.fetchHistory({
      commodityId,
      period,
      districtId,
      marketId,
      customRange: period === 'custom' ? customRange : undefined,
    });
    if (result.ok) {
      setRawObservations(result.data.observations);
      setMeta(result.data.meta);
      setErrorMessage(null);
      setStatus('ready');
    } else {
      setErrorMessage(result.message);
      setStatus('error');
    }
    setIsRefreshing(false);
  }, [commodityId, period, districtId, marketId, customRange, repository]);

  const retry = useCallback(() => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  const getCsvExport = useCallback(() => {
    if (!selectedCommodity) return '';
    return buildHistoricalCsv(
      selectedCommodity.name,
      selectedCommodity.unitOfMeasure,
      periodLabel,
      comparableObservations,
    );
  }, [selectedCommodity, periodLabel, comparableObservations]);

  const getShareSummary = useCallback(() => {
    if (!selectedCommodity || !statistics) return '';
    return buildShareSummaryText(selectedCommodity.name, periodLabel, statistics);
  }, [selectedCommodity, periodLabel, statistics]);

  return {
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
    rawObservations,
    comparableObservations,
    availableMarkets,
    statistics,
    marketComparison,
    districtComparison,
    insights,
    transparency,
    periodLabel,
    setCommodityId,
    setDistrictId,
    setMarketId,
    setPeriod,
    setCustomRange,
    setVerifiedOnly,
    setMarketSort,
    refresh,
    retry,
    getCsvExport,
    getShareSummary,
  };
}
