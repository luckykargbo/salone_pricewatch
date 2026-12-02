import { Ionicons } from '@expo/vector-icons';

import { ObservationVerificationStatus } from './dashboard';

export type CatalogueSortOption =
  | 'alpha-asc'
  | 'alpha-desc'
  | 'recent'
  | 'price-high'
  | 'price-low';

export type HistoryGranularity = 'daily' | 'weekly' | 'monthly';

export interface CatalogueCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogueCommodity {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  imageUrl: string | null;
  alternativeNames: readonly string[];
  specification: string;
  unitOfMeasure: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Strictly represents an observed market price — never an official government announcement
 * and never a machine-learning prediction.
 */
export interface CommodityMarketObservation {
  id: string;
  commodityId: string;
  price: number;
  currencyCode: string;
  unit: string;
  specification: string;
  marketName: string;
  districtCode: string;
  districtName: string;
  observedAt: string;
  source: string;
  verificationStatus: ObservationVerificationStatus;
  isDemo?: boolean;
}

export interface HistoricalObservation {
  id: string;
  commodityId: string;
  date: string;
  price: number;
  currencyCode: string;
  unit: string;
  marketName: string;
  source: string;
  granularity: HistoryGranularity;
}

export interface CommodityCatalogueItem {
  commodity: CatalogueCommodity;
  latestVerifiedObservation: CommodityMarketObservation | null;
  latestObservation: CommodityMarketObservation | null;
  /** Populated only when valid comparable historical observations exist with identical unit & spec. */
  movementPercent: number | null;
  districtsCovered: string[];
  hasPriceData: boolean;
}

export interface CommodityDetailRecord {
  commodity: CatalogueCommodity;
  category: CatalogueCategory | null;
  latestVerifiedObservation: CommodityMarketObservation | null;
  observations: CommodityMarketObservation[];
  historicalObservations: HistoricalObservation[];
  relatedCommodities: CommodityCatalogueItem[];
}

export interface CatalogueFilterState {
  query: string;
  categoryId: string | null;
  onlyVerified: boolean;
  onlyWithPriceData: boolean;
  districtCode: string | null;
  sortBy: CatalogueSortOption;
}

export interface CatalogueFetchMeta {
  source: 'backend' | 'cache' | 'registry';
  isCached: boolean;
  isBackendConnected: boolean;
  lastUpdatedAt: string | null;
}

export interface CataloguePayload {
  categories: CatalogueCategory[];
  items: CommodityCatalogueItem[];
  meta: CatalogueFetchMeta;
}
