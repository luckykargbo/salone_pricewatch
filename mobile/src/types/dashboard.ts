export type ObservationVerificationStatus = 'VERIFIED' | 'UNVERIFIED';

export type AnnouncementStatus = 'PROPOSED' | 'APPROVED' | 'EFFECTIVE' | 'ARCHIVED';

export type PriceMovementDirection = 'UP' | 'DOWN' | 'STABLE';

export interface NationalPriceOverviewSummary {
  commoditiesMonitored: number | null;
  latestVerifiedObservations: number | null;
  risingCount: number | null;
  fallingCount: number | null;
}

export interface MarketPriceUpdateItem {
  id: string;
  commodityId: string;
  commodityName: string;
  price: number;
  currencyCode: string;
  unit: string;
  marketName: string;
  districtCode: string;
  districtName: string;
  observedAt: string;
  source: string;
  verificationStatus: ObservationVerificationStatus;
  /** Only populated when a valid comparable historical observation exists with the same unit. */
  movementPercent: number | null;
}

export interface PriceMovementHighlight {
  id: string;
  commodityId: string;
  commodityName: string;
  unit: string;
  previousPrice: number;
  currentPrice: number;
  currencyCode: string;
  percentageChange: number;
  comparisonPeriod: string;
  direction: PriceMovementDirection;
}

export interface OfficialAnnouncementSummary {
  id: string;
  title: string;
  issuingAuthority: string;
  announcedAt: string;
  status: AnnouncementStatus;
  effectiveDate: string | null;
  summary: string | null;
  referenceUrl: string | null;
}

export interface ImportantUpdateAlert {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  category: 'ANNOUNCEMENT' | 'PRICE_UPDATE' | 'DISTRICT_ALERT' | 'SYSTEM';
  unread: boolean;
}

export interface DataCoverageMeta {
  districtsWithObservations: number | null;
  totalDistricts: number;
  lastSuccessfulUpdate: string | null;
  freshnessLabel: string;
  isBackendConnected: boolean;
}

export interface HomeDashboardData {
  districtCode: string | null;
  overview: NationalPriceOverviewSummary;
  latestMarketPrices: MarketPriceUpdateItem[];
  priceMovements: PriceMovementHighlight[];
  officialAnnouncements: OfficialAnnouncementSummary[];
  importantUpdates: ImportantUpdateAlert[];
  unreadNotificationsCount: number | null;
  coverage: DataCoverageMeta;
}

export type DashboardLoadStatus = 'loading' | 'ready' | 'error' | 'offline';
