import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { ColorPalette, darkColors, lightColors } from './colors';
import { radius } from './radius';
import { shadows } from './shadows';
import { layout, spacing } from './spacing';
import { fontSizes, fontWeights, lineHeights, typography } from './typography';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppTheme {
  mode: 'light' | 'dark';
  colors: ColorPalette;
  typography: typeof typography;
  fontWeights: typeof fontWeights;
  fontSizes: typeof fontSizes;
  lineHeights: typeof lineHeights;
  spacing: typeof spacing;
  layout: typeof layout;
  radius: typeof radius;
  shadows: typeof shadows;
}

interface ThemeContextValue {
  theme: AppTheme;
  preference: ThemeMode;
  setPreference: (mode: ThemeMode) => void;
}

const buildTheme = (mode: 'light' | 'dark'): AppTheme => ({
  mode,
  colors: mode === 'dark' ? darkColors : lightColors,
  typography,
  fontWeights,
  fontSizes,
  lineHeights,
  spacing,
  layout,
  radius,
  shadows,
});

export const defaultTheme: AppTheme = buildTheme('light');

const ThemeContext = createContext<ThemeContextValue>({
  theme: defaultTheme,
  preference: 'light',
  setPreference: () => undefined,
});

export const ThemeProvider: React.FC<{
  children: React.ReactNode;
  initialMode?: ThemeMode;
}> = ({ children, initialMode = 'light' }) => {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemeMode>(initialMode);

  const resolvedMode: 'light' | 'dark' =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: buildTheme(resolvedMode),
      preference,
      setPreference,
    }),
    [resolvedMode, preference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): AppTheme => useContext(ThemeContext).theme;
export const useThemeControl = (): ThemeContextValue => useContext(ThemeContext);

export { darkColors, fontSizes, fontWeights, layout, lightColors, lineHeights, radius, shadows, spacing, typography };
export type { ColorPalette };
