import { useI18nStore } from '@/i18n/useI18nStore';
import type { Language } from '@/i18n/translations';

const LOCALES: Record<Language, string> = { uk: 'uk-UA', en: 'en-US' };

/**
 * BCP-47 locale for the current UI language.
 * Read outside React on purpose — these are plain functions, not hooks.
 */
export const currentLocale = (): string => LOCALES[useI18nStore.getState().language] ?? 'uk-UA';

/** Formats a Date as YYYY-MM-DD without timezone shift. */
export const toDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Parses a YYYY-MM-DD string into a local midnight Date. */
export const parseDateString = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** Today's date as YYYY-MM-DD. */
export const todayDateString = (): string => toDateString(new Date());

/** Formats a date as "15 Aug 2026" / "15 серп. 2026 р." depending on language. */
export const formatDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString(currentLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

/** Formats a date without the year: "15 Aug" / "15 серп.". */
export const formatShortDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' });

/** Adds `days` days to a date. */
export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
