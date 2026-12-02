import { AnnouncementCategory } from '@/types/announcements';

/**
 * Expandable application-level announcement categories.
 * These are app organization categories, not an official government taxonomy unless
 * established by an authoritative Sierra Leonean source.
 */
export const ANNOUNCEMENT_CATEGORIES: readonly AnnouncementCategory[] = [
  {
    id: 'commodity-price-decisions',
    name: 'Official Commodity Price Decisions',
    slug: 'official-commodity-price-decisions',
    description: 'Authoritative price decisions and reference notices for essential goods.',
    icon: 'document-text-outline',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'fuel-energy-announcements',
    name: 'Fuel and Energy Price Announcements',
    slug: 'fuel-and-energy-price-announcements',
    description: 'Official pump price and energy tariff notices.',
    icon: 'flame-outline',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'food-agriculture-policies',
    name: 'Food and Agriculture Policies',
    slug: 'food-and-agriculture-policies',
    description: 'Policies affecting rice, staple foods, agricultural imports and harvests.',
    icon: 'leaf-outline',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'market-trade-regulations',
    name: 'Market and Trade Regulations',
    slug: 'market-and-trade-regulations',
    description: 'Trade directives, customs adjustments and municipal market regulations.',
    icon: 'briefcase-outline',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'consumer-protection-notices',
    name: 'Consumer Protection Notices',
    slug: 'consumer-protection-notices',
    description: 'Public consumer rights notices, weight standards and fair-trading alerts.',
    icon: 'shield-checkmark-outline',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'essential-supply-updates',
    name: 'Essential Commodity Supply Updates',
    slug: 'essential-commodity-supply-updates',
    description: 'Official updates on national stock availability and essential supply chains.',
    icon: 'cube-outline',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: 'other-government-announcements',
    name: 'Other Government Price-Related Announcements',
    slug: 'other-government-price-related-announcements',
    description: 'Additional verified public notices relevant to household prices.',
    icon: 'megaphone-outline',
    sortOrder: 7,
    isActive: true,
  },
];

export function getAnnouncementCategory(
  categoryId: string | null | undefined,
  categories: readonly AnnouncementCategory[] = ANNOUNCEMENT_CATEGORIES,
): AnnouncementCategory | null {
  if (!categoryId) return null;
  return categories.find((c) => c.id === categoryId) ?? null;
}
