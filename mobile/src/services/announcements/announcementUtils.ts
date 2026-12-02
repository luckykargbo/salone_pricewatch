import { Ionicons } from '@expo/vector-icons';

import { formatShortDate } from '@/features/home/utils';
import { BadgeVariant } from '@/types';
import {
  AnnouncementCategory,
  AnnouncementFilterState,
  AnnouncementVerificationStatus,
  GovernmentAnnouncement,
  GovernmentAnnouncementStatus,
} from '@/types/announcements';

export const DEFAULT_ANNOUNCEMENT_FILTERS: AnnouncementFilterState = {
  query: '',
  status: null,
  categoryId: null,
  authorityName: '',
  commodityQuery: '',
  publishedAfter: '',
  effectiveAfter: '',
};

const normalize = (value: string): string => value.toLowerCase().replace(/\s+/g, ' ').trim();

export interface StatusDefinitionMeta {
  label: string;
  shortLabel: string;
  variant: BadgeVariant;
  icon: keyof typeof Ionicons.glyphMap;
  definition: string;
}

export function getAnnouncementStatusMeta(
  status: GovernmentAnnouncementStatus,
): StatusDefinitionMeta {
  switch (status) {
    case 'PROPOSED':
      return {
        label: 'Proposed — Not Approved',
        shortLabel: 'Proposed',
        variant: 'warning',
        icon: 'time-outline',
        definition:
          'A proposal has been published but has not yet received the necessary official approval.',
      };
    case 'APPROVED':
      return {
        label: 'Approved',
        shortLabel: 'Approved',
        variant: 'primary',
        icon: 'checkmark-circle-outline',
        definition:
          'Approved by the relevant authority; its effective date may be scheduled for a future date.',
      };
    case 'EFFECTIVE':
      return {
        label: 'Effective — In Force',
        shortLabel: 'Effective',
        variant: 'success',
        icon: 'shield-checkmark-outline',
        definition:
          'This announcement has reached its stated effective date and is currently in force according to the source.',
      };
    case 'WITHDRAWN':
      return {
        label: 'Withdrawn',
        shortLabel: 'Withdrawn',
        variant: 'danger',
        icon: 'close-circle-outline',
        definition: 'The issuing authority has formally withdrawn this announcement.',
      };
    case 'EXPIRED':
      return {
        label: 'Expired',
        shortLabel: 'Expired',
        variant: 'neutral',
        icon: 'archive-outline',
        definition:
          'No longer applicable according to its stated validity period or authoritative source.',
      };
  }
}

export function getVerificationStatusMeta(status: AnnouncementVerificationStatus): {
  label: string;
  variant: BadgeVariant;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
} {
  switch (status) {
    case 'VERIFIED_OFFICIAL':
      return {
        label: 'Verified Official Source',
        variant: 'success',
        icon: 'shield-checkmark',
        description: 'Confirmed against an authoritative government publication or document.',
      };
    case 'PENDING_VERIFICATION':
      return {
        label: 'Pending Verification',
        variant: 'warning',
        icon: 'hourglass-outline',
        description:
          'Awaiting source verification. Do not treat as a confirmed official decision until verified.',
      };
    case 'SOURCE_UNAVAILABLE':
      return {
        label: 'Source Unavailable',
        variant: 'danger',
        icon: 'alert-circle-outline',
        description:
          'The original official source document cannot currently be accessed, so authenticity cannot be confirmed.',
      };
    case 'WITHDRAWN_OR_INVALIDATED':
      return {
        label: 'Withdrawn / Invalidated',
        variant: 'danger',
        icon: 'ban-outline',
        description: 'This record has been withdrawn or invalidated by the verification process.',
      };
  }
}

export function formatAnnouncementDate(isoDate: string | null | undefined): string {
  if (!isoDate || !isoDate.trim()) {
    return 'Not specified in the available source';
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Not specified in the available source';
  }
  return formatShortDate(isoDate);
}

/**
 * Selects the most relevant recent VERIFIED official announcement.
 * Never features unverified or source-unavailable records.
 */
export function selectFeaturedAnnouncement(
  announcements: readonly GovernmentAnnouncement[],
): GovernmentAnnouncement | null {
  const verified = announcements.filter(
    (a) =>
      a.source.verificationStatus === 'VERIFIED_OFFICIAL' &&
      a.status !== 'WITHDRAWN' &&
      a.status !== 'EXPIRED',
  );
  if (verified.length === 0) return null;

  const sorted = [...verified].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime();
  });
  return sorted[0];
}

export function filterAnnouncements(
  announcements: readonly GovernmentAnnouncement[],
  categories: readonly AnnouncementCategory[],
  filters: AnnouncementFilterState,
): GovernmentAnnouncement[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const queryNeedle = normalize(filters.query);
  const authorityNeedle = normalize(filters.authorityName);
  const commodityNeedle = normalize(filters.commodityQuery);

  const pubAfterMs = filters.publishedAfter
    ? new Date(`${filters.publishedAfter}T00:00:00Z`).getTime()
    : null;
  const effAfterMs = filters.effectiveAfter
    ? new Date(`${filters.effectiveAfter}T00:00:00Z`).getTime()
    : null;

  return announcements
    .filter((item) => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.categoryId && item.categoryId !== filters.categoryId) return false;

      if (authorityNeedle && !normalize(item.issuingAuthority.name).includes(authorityNeedle)) {
        return false;
      }

      if (
        commodityNeedle &&
        !item.commodities.some((c) => normalize(c.commodityName).includes(commodityNeedle))
      ) {
        return false;
      }

      if (pubAfterMs !== null && !Number.isNaN(pubAfterMs)) {
        const pubMs = new Date(item.publicationDate).getTime();
        if (Number.isNaN(pubMs) || pubMs < pubAfterMs) return false;
      }

      if (effAfterMs !== null && !Number.isNaN(effAfterMs)) {
        if (!item.effectiveDate) return false;
        const effMs = new Date(item.effectiveDate).getTime();
        if (Number.isNaN(effMs) || effMs < effAfterMs) return false;
      }

      if (!queryNeedle) return true;

      const catName = categoryMap.get(item.categoryId)?.name ?? '';
      const searchable = [
        item.title,
        item.issuingAuthority.name,
        item.issuingAuthority.shortName ?? '',
        item.referenceNumber ?? '',
        catName,
        item.summary ?? '',
        item.fullContent ?? '',
        ...item.commodities.map((c) => c.commodityName),
      ];
      return searchable.some((field) => normalize(field).includes(queryNeedle));
    })
    .sort((a, b) => new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime());
}

export function countActiveAnnouncementFilters(filters: AnnouncementFilterState): number {
  let count = 0;
  if (filters.status) count += 1;
  if (filters.categoryId) count += 1;
  if (filters.authorityName.trim()) count += 1;
  if (filters.commodityQuery.trim()) count += 1;
  if (filters.publishedAfter.trim()) count += 1;
  if (filters.effectiveAfter.trim()) count += 1;
  return count;
}

export function buildAnnouncementShareText(announcement: GovernmentAnnouncement): string {
  const statusMeta = getAnnouncementStatusMeta(announcement.status);
  const verificationMeta = getVerificationStatusMeta(announcement.source.verificationStatus);

  const lines = [
    `Salone PriceWatch — Government Announcement`,
    `Title: ${announcement.title}`,
    `Issuing Authority: ${announcement.issuingAuthority.name}`,
    `Status: ${statusMeta.label}`,
    `Verification: ${verificationMeta.label}`,
    `Publication Date: ${formatAnnouncementDate(announcement.publicationDate)}`,
    `Effective Date: ${formatAnnouncementDate(announcement.effectiveDate)}`,
  ];

  const link = announcement.source.sourceDocumentUrl ?? announcement.source.sourceUrl;
  if (link) {
    lines.push(`Official Source: ${link}`);
  }

  return lines.join('\n');
}
