export const APP_IDENTITY = {
  name: 'Salone PriceWatch',
  slug: 'salone-pricewatch',
  tagline: 'Know the price. Understand the change. Stay informed.',
  subtitle: 'National Essential Commodity Price Monitoring & Public Information for Sierra Leone',
  country: 'Sierra Leone',
  currencyCode: 'SLE',
  currencySymbol: 'NLe',
  bundleIdentifier: 'sl.pricewatch.mobile',
  phaseLabel: 'v1.0 — Citizen Mobile Application',
} as const;

export const STORAGE_KEYS = {
  ONBOARDING_COMPLETED: '@salone_pricewatch/onboarding_completed',
  USER_ACCESS_MODE: '@salone_pricewatch/user_access_mode',
  THEME_PREFERENCE: '@salone_pricewatch/theme_preference',
  PASSWORD_RECOVERY_PENDING: '@salone_pricewatch/password_recovery_pending',
} as const;

export interface OnboardingSlideItem {
  id: 'know-prices' | 'stay-informed' | 'understand-changes';
  eyebrow: string;
  title: string;
  description: string;
}

export const ONBOARDING_SLIDES: readonly OnboardingSlideItem[] = [
  {
    id: 'know-prices',
    eyebrow: 'TRANSPARENT MARKET ACCESS',
    title: 'Know What Things Cost',
    description:
      'Explore essential commodity prices and discover available market information across Sierra Leone.',
  },
  {
    id: 'stay-informed',
    eyebrow: 'VERIFIED PUBLIC NOTICES',
    title: 'Never Miss Important Updates',
    description:
      'Receive important official announcements and market-price updates that matter to you.',
  },
  {
    id: 'understand-changes',
    eyebrow: 'DATA-DRIVEN INSIGHTS',
    title: 'Understand Price Changes',
    description:
      'Explore historical price trends, compare markets and access useful economic insights.',
  },
] as const;

export const TAB_ITEMS = [
  {
    name: 'home',
    label: 'Home',
    icon: 'home-outline',
    activeIcon: 'home',
    accessibilityLabel: 'Home tab — National price overview',
  },
  {
    name: 'prices',
    label: 'Prices',
    icon: 'pricetag-outline',
    activeIcon: 'pricetag',
    accessibilityLabel: 'Prices tab — Essential commodity prices',
  },
  {
    name: 'explore',
    label: 'Explore',
    icon: 'map-outline',
    activeIcon: 'map',
    accessibilityLabel: 'Explore tab — Districts and markets',
  },
  {
    name: 'alerts',
    label: 'Alerts',
    icon: 'notifications-outline',
    activeIcon: 'notifications',
    accessibilityLabel: 'Alerts tab — Official announcements and notifications',
  },
  {
    name: 'profile',
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
    accessibilityLabel: 'Profile tab — Account and preferences',
  },
] as const;
