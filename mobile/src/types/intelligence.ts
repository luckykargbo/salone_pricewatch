import { ObservationVerificationStatus } from './dashboard';

export type AnalysisPeriod = '7d' | '30d' | '3m' | '6m' | '12m' | 'all' | 'custom';

export type PriceMovementClassification =
  | 'INCREASING'
  | 'DECREASING'
  | 'STABLE'
  | 'INSUFFICIENT_DATA';

export type MarketComparisonSort = 'lowest' | 'highest' | 'alpha';

export interface CustomDateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

/**
 * Full metadata record for a genuine observed market price.
 * Never represents an official government announcement or a machine-learning prediction.
 */
export interface PriceObservationRecord {
  id: string;
  commodityId: string;
  specification: string;
  price: number;
  currencyCode: string;
  unit: string;
  marketId: string;
  marketName: string;
  districtId: string;
  districtName: string;
  observationDate: string; // ISO date
  collectionDate: string; // ISO date
  source: string;
  verificationStatus: ObservationVerificationStatus;
  verificationDate: string | null;
}

export interface PriceStatisticsResult {
  min: number | null;
  max: number | null;
  average: number | null;
  median: number | null;
  latest: number | null;
  previousComparable: number | null;
  absoluteChange: number | null;
  percentageChange: number | null;
  observationCount: number;
  excludedCount: number;
  classification: PriceMovementClassification;
  classificationReason: string;
  unit: string;
  specification: string;
  currencyCode: string;
  periodStart: string | null;
  periodEnd: string | null;
}

export interface MarketComparisonEntry {
  marketId: string;
  marketName: string;
  districtId: string;
  districtName: string;
  latestPrice: number;
  currencyCode: string;
  unit: string;
  specification: string;
  observationDate: string;
  source: string;
  verificationStatus: ObservationVerificationStatus;
}

export interface MarketComparisonResult {
  entries: MarketComparisonEntry[];
  excludedIncompatibleCount: number;
  hasMixedObservationDates: boolean;
}

export interface DistrictComparisonEntry {
  districtId: string;
  districtName: string;
  averagePrice: number;
  observationCount: number;
  marketCount: number;
  latestObservationDate: string;
  currencyCode: string;
  unit: string;
  coverageNote: string;
}

export interface PriceTrendInsight {
  id: string;
  text: string;
  basis: string;
}

export interface DataTransparencySummary {
  totalObservations: number;
  verifiedObservations: number;
  unverifiedObservations: number;
  availableMarketsCount: number;
  availableDistrictsCount: number;
  totalNationalDistricts: number;
  periodLabel: string;
  lastUpdatedAt: string | null;
  limitationsNote: string;
}

export interface IntelligenceFetchMeta {
  source: 'backend' | 'cache' | 'unconnected';
  isCached: boolean;
  isBackendConnected: boolean;
  lastUpdatedAt: string | null;
}

export interface PriceIntelligencePayload {
  commodityId: string;
  observations: PriceObservationRecord[];
  meta: IntelligenceFetchMeta;
}
