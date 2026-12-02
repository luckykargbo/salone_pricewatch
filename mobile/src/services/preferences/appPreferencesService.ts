import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/constants/app';
import { ThemeMode } from '@/theme';

const VALID_THEMES: readonly ThemeMode[] = ['light', 'dark', 'system'];

export async function loadSavedThemePreference(): Promise<ThemeMode | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.THEME_PREFERENCE);
    if (raw && (VALID_THEMES as readonly string[]).includes(raw)) {
      return raw as ThemeMode;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveThemePreference(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.THEME_PREFERENCE, mode);
  } catch {
    // Non-fatal local storage write failure
  }
}
