import { Ionicons } from '@expo/vector-icons';

export type GovernmentAnnouncementStatus =
  | 'PROPOSED'
  | 'APPROVED'
  | 'EFFECTIVE'
  | 'WITHDRAWN'
  | 'EXPIRED';

export type AnnouncementVerificationStatus =
  | 'VERIFIED_OFFICIAL'
  | 'PENDING_VERIFICATION'
  | 'SOURCE_UNAVAILABLE'
  | 'WITHDRAWN_OR_INVALIDATED';

export type GeographicScopeType =
  | 'NATIONAL'
  | 'DISTRICTS'
  | 'MARKETS'
  | 'REGIONS'
  | 'OTHER';

export interface AnnouncementCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  sortOrder: number;
  isActive: boolean;
}

export interface IssuingAuthority {
  id: string;
  name: string;
  shortName: string | null;
  websiteUrl: string | null;
  isVerifiedAuthority: boolean;
}

/**
 * Commodity price stated explicitly inside an authoritative government announcement.
 * Never a market observation and never a machine-learning prediction.
 */
export interface AnnouncementCommodityItem {
  commodityId: string | null;
  commodityName: string;
  specification: string | null;
  price: number | null;
  currencyCode: string;
  unit: string | null;
  applicableLocation: string | null;
  effectiveDate: string | null;
}

export interface AnnouncementGeographicScope {
  scopeType: GeographicScopeType;
  label: string;
  areas: readonly string[];
}

export interface AnnouncementSourceRecord {
  sourceTitle: string | null;
  issuingAuthorityName: string;
  sourceUrl: string | null;
  sourceDocumentUrl: string | null;
  sourceDocumentRef: string | null;
  publicationDate: string | null;
  verificationStatus: AnnouncementVerificationStatus;
  verificationMethod: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
}

export interface AnnouncementStatusHistoryEntry {
  id: string;
  status: GovernmentAnnouncementStatus | 'AMENDED';
  date: string;
  note: string;
  sourceRef: string | null;
  versionNumber: number;
}

export interface GovernmentAnnouncement {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  /** True when the summary is an explanatory note rather than verbatim official text. */
  isExplanatorySummary: boolean;
  fullContent: string | null;
  issuingAuthority: IssuingAuthority;
  categoryId: string;
  referenceNumber: string | null;
  publicationDate: string;
  approvalDate: string | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  withdrawalDate: string | null;
  status: GovernmentAnnouncementStatus;
  commodities: readonly AnnouncementCommodityItem[];
  geographicScope: AnnouncementGeographicScope | null;
  source: AnnouncementSourceRecord;
  statusHistory: readonly AnnouncementStatusHistoryEntry[];
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementFilterState {
  query: string;
  status: GovernmentAnnouncementStatus | null;
  categoryId: string | null;
  authorityName: string;
  commodityQuery: string;
  publishedAfter: string; // YYYY-MM-DD or ''
  effectiveAfter: string; // YYYY-MM-DD or ''
}

export interface AnnouncementsFetchMeta {
  source: 'backend' | 'cache' | 'unconnected';
  isCached: boolean;
  isBackendConnected: boolean;
  lastUpdatedAt: string | null;
}

export interface AnnouncementsPayload {
  categories: AnnouncementCategory[];
  announcements: GovernmentAnnouncement[];
  meta: AnnouncementsFetchMeta;
}
