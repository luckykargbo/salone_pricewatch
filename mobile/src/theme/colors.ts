export interface ColorPalette {
  // Brand & Core
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primarySoft: string;

  secondary: string;
  secondaryLight: string;
  secondarySoft: string;

  accent: string;
  accentLight: string;
  accentSoft: string;

  // Sierra Leone subtle civic identity accents
  saloneGreen: string;
  saloneWhite: string;
  saloneBlue: string;

  // Surfaces & Backgrounds
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  overlay: string;

  // Borders & Dividers
  border: string;
  borderStrong: string;
  divider: string;

  // Typography
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  textOnPrimary: string;
  textOnSecondary: string;

  // Semantic Status
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;

  // Navigation
  tabBarBackground: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

export const lightColors: ColorPalette = {
  primary: '#0F294A',
  primaryLight: '#1E4373',
  primaryDark: '#091A31',
  primarySoft: '#EBF1F8',

  secondary: '#0D7C7B',
  secondaryLight: '#149E9C',
  secondarySoft: '#E6F5F5',

  accent: '#C98A1A',
  accentLight: '#E5A93B',
  accentSoft: '#FDF4E3',

  saloneGreen: '#1EB53A',
  saloneWhite: '#FFFFFF',
  saloneBlue: '#0072C6',

  background: '#F7F9FC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EFF3F8',
  overlay: 'rgba(15, 41, 74, 0.55)',

  border: '#DCE3EC',
  borderStrong: '#B8C5D6',
  divider: '#E6ECF3',

  textPrimary: '#111827',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',
  textOnSecondary: '#FFFFFF',

  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',

  tabBarBackground: '#FFFFFF',
  tabBarBorder: '#DCE3EC',
  tabActive: '#0F294A',
  tabInactive: '#64748B',
};

export const darkColors: ColorPalette = {
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#1D4ED8',
  primarySoft: '#172554',

  secondary: '#2DD4BF',
  secondaryLight: '#5EEAD4',
  secondarySoft: '#134E4A',

  accent: '#F59E0B',
  accentLight: '#FBBF24',
  accentSoft: '#451A03',

  saloneGreen: '#22C55E',
  saloneWhite: '#F8FAFC',
  saloneBlue: '#38BDF8',

  background: '#0B1320',
  surface: '#111C2E',
  surfaceElevated: '#17263D',
  surfaceMuted: '#1B2A42',
  overlay: 'rgba(0, 0, 0, 0.7)',

  border: '#24354F',
  borderStrong: '#334B6E',
  divider: '#1E2E47',

  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textInverse: '#0F172A',
  textOnPrimary: '#FFFFFF',
  textOnSecondary: '#042F2E',

  success: '#22C55E',
  successSoft: '#14532D',
  warning: '#F59E0B',
  warningSoft: '#451A03',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  info: '#38BDF8',
  infoSoft: '#0C4A6E',

  tabBarBackground: '#111C2E',
  tabBarBorder: '#24354F',
  tabActive: '#60A5FA',
  tabInactive: '#94A3B8',
};
