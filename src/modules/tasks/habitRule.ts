import type { HabitFormulaType, HabitRule } from './types';
import { addDays } from './dateUtils';
import { useI18nStore } from '@/i18n/useI18nStore';

export const HABIT_FORMULA_OPTIONS: { value: HabitFormulaType; labelKey: string }[] = [
  { value: 'EVERY_N_DAYS', labelKey: 'habit.formula.everyNDays' },
  { value: 'PROGRESSIVE_2N', labelKey: 'habit.formula.progressive' },
  { value: 'WEEKDAYS', labelKey: 'habit.formula.weekdays' },
  { value: 'MONTHLY', labelKey: 'habit.formula.monthly' },
];

export const WEEKDAY_LABELS: { value: number; shortKey: string; fullKey: string }[] = [
  { value: 1, shortKey: 'weekday.mon', fullKey: 'weekday.monday' },
  { value: 2, shortKey: 'weekday.tue', fullKey: 'weekday.tuesday' },
  { value: 3, shortKey: 'weekday.wed', fullKey: 'weekday.wednesday' },
  { value: 4, shortKey: 'weekday.thu', fullKey: 'weekday.thursday' },
  { value: 5, shortKey: 'weekday.fri', fullKey: 'weekday.friday' },
  { value: 6, shortKey: 'weekday.sat', fullKey: 'weekday.saturday' },
  { value: 7, shortKey: 'weekday.sun', fullKey: 'weekday.sunday' },
];

const toWeekdayNumber = (date: Date): number => {
  const day = date.getDay(); // 0 = Sunday ... 6 = Saturday
  return day === 0 ? 7 : day;
};

/**
 * Frequency Formula Engine — computes the next due date of a habit.
 *
 * - EVERY_N_DAYS (n + X): next day after `intervalValue` days (n + 1 when X = 1).
 * - PROGRESSIVE_2N (2n): the interval doubles: 1, 2, 4, 8... days.
 * - WEEKDAYS: the next selected weekday (strictly after `fromDate`).
 * - MONTHLY: the `dayOfMonth`-th day of the next month (respecting month length).
 *
 * @param completionCount number of completions before the current one (for 2n).
 * @returns the next date, or undefined if the formula yields nothing.
 */
export const computeNextDueDate = (
  rule: HabitRule,
  fromDate: Date,
  completionCount = 0
): Date | undefined => {
  switch (rule.formulaType) {
    case 'EVERY_N_DAYS':
      return addDays(fromDate, rule.intervalValue ?? 1);
    case 'PROGRESSIVE_2N':
      return addDays(fromDate, Math.pow(2, completionCount));
    case 'WEEKDAYS': {
      const days = rule.selectedWeekdays ?? [];
      if (days.length === 0) return undefined;
      for (let offset = 1; offset <= 7; offset += 1) {
        const candidate = addDays(fromDate, offset);
        if (days.includes(toWeekdayNumber(candidate))) return candidate;
      }
      return undefined;
    }
    case 'MONTHLY': {
      const targetDay = rule.dayOfMonth ?? 1;
      let candidate = new Date(fromDate.getFullYear(), fromDate.getMonth() + 1, 1);
      const lastDay = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
      candidate = new Date(candidate.getFullYear(), candidate.getMonth(), Math.min(targetDay, lastDay));
      if (candidate <= fromDate) {
        candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 1);
        const nextLastDay = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
        candidate = new Date(candidate.getFullYear(), candidate.getMonth(), Math.min(targetDay, nextLastDay));
      }
      return candidate;
    }
    default:
      return undefined;
  }
};

export const habitRuleLabel = (rule: HabitRule): string => {
  const t = (key: string, params?: Record<string, string | number>) =>
    useI18nStore.getState().t(key, params);

  switch (rule.formulaType) {
    case 'EVERY_N_DAYS': {
      const interval = rule.intervalValue ?? 1;
      return interval <= 1
        ? t('habit.label.daily')
        : t('habit.label.everyNDays', { n: interval });
    }
    case 'PROGRESSIVE_2N':
      return t('habit.label.progressive');
    case 'WEEKDAYS': {
      const days = rule.selectedWeekdays ?? [];
      if (days.length === 0) return t('habit.label.weekdays');
      return days
        .map((d) => WEEKDAY_LABELS.find((w) => w.value === d)?.shortKey ?? String(d))
        .map((key) => t(key))
        .join(', ');
    }
    case 'MONTHLY':
      return t('habit.label.monthly', { n: rule.dayOfMonth ?? 1 });
    default:
      return '';
  }
};
