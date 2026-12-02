import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { COMMODITY_CATEGORIES } from '@/data/commodities';

const SELECTED_DISTRICT_STORAGE_KEY = '@salone_pricewatch/selected_district_code';

export interface HomeCategoryShortcut {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
}

/**
 * Combines the shared Phase 2 commodity category registry with the fifth
 * "Other Essential Goods" category required on the Citizen Home Dashboard.
 */
export const HOME_CATEGORY_SHORTCUTS: readonly HomeCategoryShortcut[] = [
  ...COMMODITY_CATEGORIES.map((category) => ({
    id: category.id,
    name: category.name,
    icon: category.icon,
  })),
  {
    id: 'other-essential-goods',
    name: 'Other essential goods',
    icon: 'cube-outline',
  },
];

export function getTimeOfDayGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning!';
  if (hour < 17) return 'Good afternoon!';
  return 'Good evening!';
}

export function extractFirstName(fullName: string | null | undefined): string | null {
  const trimmed = fullName?.trim();
  if (!trimmed) return null;
  const first = trimmed.split(/\s+/)[0];
  return first || null;
}

export function formatLeonePrice(amount: number, currencySymbol = 'NLe'): string {
  if (!Number.isFinite(amount)) return `${currencySymbol} —`;
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currencySymbol} ${formatted}`;
}

/**
 * Calculates percentage change only when units match and previousPrice > 0.
 * Returns null if observations are incomparable.
 */
export function calculateSafePercentageChange(
  previousPrice: number,
  currentPrice: number,
  previousUnit: string,
  currentUnit: string,
): number | null {
  if (!Number.isFinite(previousPrice) || !Number.isFinite(currentPrice)) return null;
  if (previousPrice <= 0) return null;
  if (previousUnit.trim().toLowerCase() !== currentUnit.trim().toLowerCase()) return null;
  return Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(1));
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Date unavailable';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export async function getSavedGuestDistrict(): Promise<string | null> {
  try {
    const value = await AsyncStorage.getItem(SELECTED_DISTRICT_STORAGE_KEY);
    return value && value.trim().length > 0 ? value : null;
  } catch {
    return null;
  }
}

export async function setSavedGuestDistrict(districtCode: string | null): Promise<void> {
  try {
    if (!districtCode) {
      await AsyncStorage.removeItem(SELECTED_DISTRICT_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(SELECTED_DISTRICT_STORAGE_KEY, districtCode);
    }
  } catch {
    // Non-fatal storage fallback.
  }
}
