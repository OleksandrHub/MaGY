import React from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore, capacityForDate } from '@/modules/settings/store/useSettingsStore';
import { WEEKDAY_KEYS } from '@/modules/settings/types';
import { useT } from '@/i18n/useI18nStore';
import { todayDateString } from '../dateUtils';
import { cn } from '@/lib/utils';

/**
 * Day Capacity indicator (Time Budgeting). Sums the estimated time of today's
 * active tasks and compares it with the free focus budget (24h − sleep −
 * routines): green ≤80%, yellow 80–100%, red >100% (overload).
 */
export const DayCapacity: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const dayCapacity = useSettingsStore((state) => state.dayCapacity);
  const timeBudgetEnabled = useSettingsStore((state) => state.timeBudgetEnabled);

  /** Feature off → the indicator (and warnings) are hidden entirely. */
  if (!timeBudgetEnabled) return null;

  const today = todayDateString();
  const capacity = capacityForDate(dayCapacity, new Date());
  const budgetHours = Math.max(0, 24 - capacity.sleepHours - capacity.routineHours);
  const budgetMinutes = budgetHours * 60;
  /** Weekday of today (Monday-first) for the label. */
  const todayWeekday = WEEKDAY_KEYS[(new Date().getDay() + 6) % 7];

  /** Completed tasks count too — time already spent today is still capacity used. */
  const plannedMinutes = tasks
    .filter((task) => task.dueDate === today)
    .reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);

  const percent = budgetMinutes > 0 ? (plannedMinutes / budgetMinutes) * 100 : 0;
  const clamped = Math.min(100, percent);

  const isOverload = percent > 100;
  const isFull = percent > 80 && !isOverload;
  const isOk = percent <= 80;

  const formatHours = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} ${t('budget.minSuffix')}`;
    if (m === 0) return `${h} ${t('budget.hourSuffix')}`;
    return `${h} ${t('budget.hourSuffix')} ${m} ${t('budget.minSuffix')}`;
  };

  return (
    <div className="mb-4 p-4 bg-magy-surface border border-magy-border rounded-xl">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <span className="text-sm font-bold text-magy-text">
          {t('budget.title')}
          <span className="ml-2 text-xs font-normal text-magy-muted">
            {t('budget.day', { day: t(`weekday.${todayWeekday}`) })}
          </span>
        </span>
        <span
          className={cn(
            'text-xs font-bold px-2 py-0.5 rounded-full',
            isOverload && 'bg-magy-error! text-magy-dark-bg!',
            isFull && 'bg-magy-warning! text-magy-dark-bg!',
            isOk && 'bg-magy-teal-primary! text-magy-dark-bg!'
          )}
        >
          {plannedMinutes} / {budgetMinutes} {t('budget.minSuffix')}
        </span>
      </div>

      <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', isOverload && 'bg-magy-error', isFull && 'bg-magy-warning', isOk && 'bg-magy-teal-primary')}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <p className={cn('mt-2 text-xs', isOverload ? 'text-magy-error-text font-bold' : 'text-magy-muted')}>
        {isOverload && `⚠️ ${t('budget.overload', { planned: formatHours(plannedMinutes), limit: formatHours(budgetMinutes) })}`}
        {isFull && !isOverload && t('budget.full', { planned: formatHours(plannedMinutes), limit: formatHours(budgetMinutes) })}
        {isOk && t('budget.ok', { planned: formatHours(plannedMinutes), limit: formatHours(budgetMinutes) })}
      </p>
    </div>
  );
};
