export type ForecastAvailabilityStatus =
  | 'FORECAST_AVAILABLE'
  | 'INSUFFICIENT_HISTORICAL_DATA'
  | 'DATA_QUALITY_ISSUE'
  | 'MODEL_PERFORMANCE_INADEQUATE'
  | 'TEMPORARILY_UNAVAILABLE';

export type ForecastHorizonDays = 7 | 14 | 30;

export type ForecastModelType =
  | 'NAIVE'
  | 'MOVING_AVERAGE'
  | 'EXPONENTIAL_SMOOTHING'
  | 'RANDOM_FOREST'
  | 'GRADIENT_BOOSTING';

export interface HistoricalPricePoint {
  date: string;
  price: number;
  currency: string;
  unit: string;
  marketName: string;
  verificationStatus: 'VERIFIED' | 'UNVERIFIED';
}

export interface ForecastPricePoint {
  targetDate: string;
  predictedPrice: number;
  lowerBound: number | null;
  upperBound: number | null;
  currency: string;
  unit: string;
}

export interface ForecastModelMetrics {
  mae: number;
  rmse: number;
  mape: number | null;
  smape: number | null;
  validationSampleSize: number;
}

export interface ForecastModelMetadata {
  modelId: string;
  modelName: string;
  modelType: ForecastModelType;
  version: string;
  trainingPeriodStart: string;
  trainingPeriodEnd: string;
  trainingDatasetSize: number;
  metrics: ForecastModelMetrics;
  trainedAt: string;
  status: 'ACTIVE' | 'ARCHIVED' | 'DISABLED';
}

export interface CommodityForecastRecord {
  forecastId: string | null;
  commodityId: string;
  commodityName: string;
  marketId: string | null;
  marketName: string | null;
  districtId: string | null;
  districtName: string | null;
  granularity: 'commodity' | 'market' | 'district';
  horizonDays: ForecastHorizonDays;
  availabilityStatus: ForecastAvailabilityStatus;
  availabilityReason: string;
  currency: string;
  measurementUnit: string;
  latestObservedPrice: number | null;
  latestObservedDate: string | null;
  forecastGeneratedAt: string | null;
  historicalPoints: HistoricalPricePoint[];
  forecastPoints: ForecastPricePoint[];
  model: ForecastModelMetadata | null;
  uncertaintyAvailable: boolean;
  uncertaintyNote: string;
  dataCoverageSummary: string;
  disclaimer: string;
}

export const FORECAST_MANDATORY_DISCLAIMER =
  'These figures are statistical estimates based on available historical observations. They are not guaranteed future prices or official government price decisions.';
