import type { HabitFormulaType, HabitRule } from './types';
import { addDays } from './dateUtils';

export const HABIT_FORMULA_OPTIONS: { value: HabitFormulaType; label: string }[] = [
  { value: 'EVERY_N_DAYS', label: 'Кожні N днів (n + X)' },
  { value: 'PROGRESSIVE_2N', label: 'Прогресивний (2n)' },
  { value: 'WEEKDAYS', label: 'Конкретні дні тижня' },
  { value: 'MONTHLY', label: 'Щомісяця' },
];

export const WEEKDAY_LABELS: { value: number; short: string; full: string }[] = [
  { value: 1, short: 'Пн', full: 'Понеділок' },
  { value: 2, short: 'Вт', full: 'Вівторок' },
  { value: 3, short: 'Ср', full: 'Середа' },
  { value: 4, short: 'Чт', full: 'Четвер' },
  { value: 5, short: 'Пт', full: "П'ятниця" },
  { value: 6, short: 'Сб', full: 'Субота' },
  { value: 7, short: 'Нд', full: 'Неділя' },
];

const toWeekdayNumber = (date: Date): number => {
  const day = date.getDay(); // 0 = Неділя ... 6 = Субота
  return day === 0 ? 7 : day;
};

/**
 * Frequency Formula Engine — обчислює наступну дату виконання звички.
 *
 * - EVERY_N_DAYS (n + X): наступний день через `intervalValue` днів (n + 1 при X = 1).
 * - PROGRESSIVE_2N (2n): інтервал подвоюється: 1, 2, 4, 8... днів.
 * - WEEKDAYS: наступний обраний день тижня (суворо після `fromDate`).
 * - MONTHLY: `dayOfMonth`-е число наступного місяця (з урахуванням довжини місяця).
 *
 * @param completionCount кількість виконань до поточного (для 2n).
 * @returns наступна дата, або undefined, якщо формула не дає результату.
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
  switch (rule.formulaType) {
    case 'EVERY_N_DAYS': {
      const interval = rule.intervalValue ?? 1;
      return interval <= 1 ? 'Щодня' : `Кожні ${interval} днів`;
    }
    case 'PROGRESSIVE_2N':
      return 'Прогресія 2n';
    case 'WEEKDAYS': {
      const days = rule.selectedWeekdays ?? [];
      if (days.length === 0) return 'Дні тижня';
      return days
        .map((d) => WEEKDAY_LABELS.find((w) => w.value === d)?.short ?? String(d))
        .join(', ');
    }
    case 'MONTHLY':
      return `Щомісяця (${rule.dayOfMonth ?? 1}-го)`;
    default:
      return '';
  }
};
