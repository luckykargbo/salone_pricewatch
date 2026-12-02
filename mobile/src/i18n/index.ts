import { en, MessageKey } from './en';

export type LanguageCode = 'en' | 'kri';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  available: boolean;
}

/**
 * To add a language: create its catalogue, register it in `catalogues`, set `available: true`
 * here, and allow its code in the `profiles.language` database constraint.
 */
export const LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', label: 'English', available: true },
  { code: 'kri', label: 'Krio', available: false },
];

const catalogues: Partial<Record<LanguageCode, Partial<Record<MessageKey, string>>>> = { en };

/** Falls back to English for untranslated messages. */
export function t(key: MessageKey, language: LanguageCode = 'en'): string {
  return catalogues[language]?.[key] ?? en[key];
}

export type { MessageKey };
