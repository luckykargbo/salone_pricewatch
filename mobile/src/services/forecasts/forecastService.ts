import AsyncStorage from '@react-native-async-storage/async-storage';

import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import {
  CommodityForecastRecord,
  FORECAST_MANDATORY_DISCLAIMER,
  ForecastHorizonDays,
} from '@/types/forecasts';

const FORECAST_CACHE_PREFIX = 'salone_pricewatch_forecast_v1:';

interface ApiForecastResponse {
  forecast_id?: string | null;
  commodity_id: string;
  commodity_name: string;
  market_id?: string | null;
  market_name?: string | null;
  district_id?: string | null;
  district_name?: string | null;
  granularity: 'commodity' | 'market' | 'district';
  horizon_days: ForecastHorizonDays;
  availability_status: CommodityForecastRecord['availabilityStatus'];
  availability_reason: string;
  currency?: string;
  measurement_unit: string;
  latest_observed_price?: number | null;
  latest_observed_date?: string | null;
  forecast_generated_at?: string | null;
  historical_points?: {
    date: string;
    price: number;
    currency: string;
    unit: string;
    market_name: string;
    verification_status: 'VERIFIED' | 'UNVERIFIED';
  }[];
  forecast_points?: {
    target_date: string;
    predicted_price: number;
    lower_bound?: number | null;
    upper_bound?: number | null;
    currency: string;
    unit: string;
  }[];
  model?: {
    model_id: string;
    model_name: string;
    model_type: CommodityForecastRecord['model'] extends infer T
      ? T extends { modelType: infer M }
        ? M
        : never
      : never;
    version: string;
    training_period_start: string;
    training_period_end: string;
    training_dataset_size: number;
    metrics: {
      mae: number;
      rmse: number;
      mape?: number | null;
      smape?: number | null;
      validation_sample_size: number;
    };
    trained_at: string;
    status: 'ACTIVE' | 'ARCHIVED' | 'DISABLED';
  } | null;
  uncertainty_available?: boolean;
  uncertainty_note?: string;
  data_coverage_summary?: string;
  disclaimer?: string;
}

function getApiBaseUrl(): string | null {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, '');
}

function mapApiResponse(raw: ApiForecastResponse): CommodityForecastRecord {
  return {
    forecastId: raw.forecast_id ?? null,
    commodityId: raw.commodity_id,
    commodityName: raw.commodity_name,
    marketId: raw.market_id ?? null,
    marketName: raw.market_name ?? null,
    districtId: raw.district_id ?? null,
    districtName: raw.district_name ?? null,
    granularity: raw.granularity,
    horizonDays: raw.horizon_days,
    availabilityStatus: raw.availability_status,
    availabilityReason: raw.availability_reason,
    currency: raw.currency ?? 'SLE',
    measurementUnit: raw.measurement_unit,
    latestObservedPrice: raw.latest_observed_price ?? null,
    latestObservedDate: raw.latest_observed_date ?? null,
    forecastGeneratedAt: raw.forecast_generated_at ?? null,
    historicalPoints: (raw.historical_points ?? []).map((pt) => ({
      date: pt.date,
      price: pt.price,
      currency: pt.currency,
      unit: pt.unit,
      marketName: pt.market_name,
      verificationStatus: pt.verification_status,
    })),
    forecastPoints: (raw.forecast_points ?? []).map((pt) => ({
      targetDate: pt.target_date,
      predictedPrice: pt.predicted_price,
      lowerBound: pt.lower_bound ?? null,
      upperBound: pt.upper_bound ?? null,
      currency: pt.currency,
      unit: pt.unit,
    })),
    model: raw.model
      ? {
          modelId: raw.model.model_id,
          modelName: raw.model.model_name,
          modelType: raw.model.model_type,
          version: raw.model.version,
          trainingPeriodStart: raw.model.training_period_start,
          trainingPeriodEnd: raw.model.training_period_end,
          trainingDatasetSize: raw.model.training_dataset_size,
          metrics: {
            mae: raw.model.metrics.mae,
            rmse: raw.model.metrics.rmse,
            mape: raw.model.metrics.mape ?? null,
            smape: raw.model.metrics.smape ?? null,
            validationSampleSize: raw.model.metrics.validation_sample_size,
          },
          trainedAt: raw.model.trained_at,
          status: raw.model.status,
        }
      : null,
    uncertaintyAvailable: Boolean(raw.uncertainty_available),
    uncertaintyNote:
      raw.uncertainty_note ??
      'Prediction intervals are only shown when sufficient validation residuals exist.',
    dataCoverageSummary:
      raw.data_coverage_summary ?? '0 verified observations ingested for this forecast scope.',
    disclaimer: raw.disclaimer ?? FORECAST_MANDATORY_DISCLAIMER,
  };
}

export function buildHonestUnavailableForecast(
  commodityId: string,
  horizonDays: ForecastHorizonDays,
  reason?: string,
): CommodityForecastRecord {
  const item = CATALOGUE_COMMODITIES.find((c) => c.id === commodityId);
  return {
    forecastId: null,
    commodityId,
    commodityName: item?.name ?? commodityId,
    marketId: null,
    marketName: null,
    districtId: null,
    districtName: null,
    granularity: 'commodity',
    horizonDays,
    availabilityStatus: 'INSUFFICIENT_HISTORICAL_DATA',
    availabilityReason:
      reason ??
      'Verified historical market observations for this commodity have not yet reached the minimum chronological threshold required for backend forecasting.',
    currency: 'SLE',
    measurementUnit: item?.unitOfMeasure ?? 'unit',
    latestObservedPrice: null,
    latestObservedDate: null,
    forecastGeneratedAt: null,
    historicalPoints: [],
    forecastPoints: [],
    model: null,
    uncertaintyAvailable: false,
    uncertaintyNote: 'No prediction intervals are available without sufficient verified history.',
    dataCoverageSummary: '0 verified observations ingested for this forecast scope.',
    disclaimer: FORECAST_MANDATORY_DISCLAIMER,
  };
}

/**
 * Fetches an authoritative backend-computed price forecast.
 * Strictly NEVER runs ML calculations or fabricates forecasts on the client device.
 */
export async function fetchCommodityForecast(
  commodityId: string,
  horizonDays: ForecastHorizonDays = 7,
): Promise<CommodityForecastRecord> {
  const cacheKey = `${FORECAST_CACHE_PREFIX}${commodityId}:${horizonDays}`;
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    return buildHonestUnavailableForecast(commodityId, horizonDays);
  }

  try {
    const url = `${baseUrl}/api/v1/forecasts/commodity/${encodeURIComponent(
      commodityId,
    )}?horizon_days=${horizonDays}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Forecast API returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as ApiForecastResponse;
    const mapped = mapApiResponse(payload);
    await AsyncStorage.setItem(cacheKey, JSON.stringify(mapped)).catch(() => undefined);
    return mapped;
  } catch (err) {
    const cachedRaw = await AsyncStorage.getItem(cacheKey).catch(() => null);
    if (cachedRaw) {
      try {
        return JSON.parse(cachedRaw) as CommodityForecastRecord;
      } catch {
        // Ignore corrupt cache
      }
    }
    throw err instanceof Error ? err : new Error('Unable to load price forecast right now.');
  }
}
