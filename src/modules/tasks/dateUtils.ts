import { useI18nStore } from '@/i18n/useI18nStore';
import type { Language } from '@/i18n/uk';

// #region Constants

const LOCALES: Record<Language, string> = { uk: 'uk-UA', en: 'en-US' };

const DAYS_PER_WEEK = 7;

const SUNDAY_INDEX = 7;

// #endregion

// #region Public API

// Read outside React on purpose — these are plain functions, not hooks.
export const currentLocale = (): string => LOCALES[useI18nStore.getState().language] ?? 'uk-UA';

// Formats a Date as YYYY-MM-DD without timezone shift.
export const toDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateString = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const todayDateString = (): string => toDateString(new Date());

export const formatDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString(currentLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatShortDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' });

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// Monday is day 1 and Sunday day 7, matching HabitRule.selectedWeekdays.
export const weekdayNumber = (date: Date): number => (date.getDay() === 0 ? SUNDAY_INDEX : date.getDay());

// Monday of the week `date` falls in (week starts on Monday everywhere here).
export const startOfWeek = (date: Date): Date => addDays(date, 1 - weekdayNumber(date));

export const startOfWeekDateString = (date: Date = new Date()): string =>
  toDateString(startOfWeek(date));

// The end date a manual habit extension proposes by default — a week out.
// The user picks the real one in the dialog, so this is only the starting
// suggestion. See docs/dev/habit-manual-extension.md.
export const defaultHabitHorizon = (date: Date = new Date()): Date => addDays(date, DAYS_PER_WEEK);

export const defaultHabitHorizonDateString = (date: Date = new Date()): string =>
  toDateString(defaultHabitHorizon(date));

// #endregion
