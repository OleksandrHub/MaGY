import React from 'react';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore, PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useBudgetStore, toUAH, formatUAH } from '@/modules/budget/store/useBudgetStore';
import { goalProgress } from '@/lib/progress';
import { parseDateString, addDays, toDateString } from '@/modules/tasks/dateUtils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { BarChart, Donut, ProgressBar } from './charts';
import { BarChart3Icon, Clock3Icon, CircleGaugeIcon, TargetIcon, TimerIcon, ScaleIcon, WalletIcon } from 'lucide-react';

/** Days of the week in Mon-first order (0 = Monday … 6 = Sunday). */
const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Maps a JS Date to a Mon-first weekday index (0 = Monday … 6 = Sunday). */
const mondayFirst = (date: Date): number => (date.getDay() + 6) % 7;

/** Formats minutes as "1h 30m" / "45m". */
const formatMinutes = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

export const AnalyticsModule: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const goals = useGoalStore((state) => state.goals);
  const modules = useModuleStore((state) => state.modules);
  const transactions = useBudgetStore((state) => state.transactions);
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);

  /* ---------- 1. Tasks completion rate (Mon–Sun) ---------- */
  /** Completed tasks grouped by the weekday of their completion date. */
  const completionByWeekday = WEEKDAY_ORDER.map(() => 0);
  tasks.forEach((task) => {
    if (task.isCompleted && task.completedAt) {
      const weekday = mondayFirst(parseDateString(task.completedAt));
      completionByWeekday[weekday] += 1;
    }
  });

  /* ---------- 2. Focus hours (from Pomodoro timeLog, last 7 days) ---------- */
  const today = new Date();
  const last7Days = Array.from({ length: 7 }, (_, index) =>
    toDateString(addDays(today, index - 6))
  );
  /**
   * Focus minutes per day over the last 7 days, keyed by YYYY-MM-DD.
   *
   * Before the series fix, a completed habit occurrence copied its timeLog onto
   * every materialized date — so the same pomodoro entry could exist on many
   * copies. Deduplicate identical (at, minutes) entries within a series.
   */
  const seenTimeLog = new Set<string>();
  const focusByDay: Record<string, number> = {};
  let totalSessions = 0;
  tasks.forEach((task) => {
    (task.timeLog ?? []).forEach((entry) => {
      const key = `${task.seriesId ?? task.id}:${entry.at}:${entry.minutes}`;
      if (seenTimeLog.has(key)) return;
      seenTimeLog.add(key);
      totalSessions += 1;
      const day = String(entry.at).slice(0, 10);
      focusByDay[day] = (focusByDay[day] ?? 0) + entry.minutes;
    });
  });
  const focusData = last7Days.map((day) => ({
    label: parseDateString(day).toLocaleDateString(language === 'en' ? 'en-US' : 'uk-UA', {
      weekday: 'short',
    }),
    value: Math.round((focusByDay[day] ?? 0) / 60 * 10) / 10,
    color: 'var(--color-magy-lime-primary, #C7EA46)',
  }));
  const totalFocusMinutes = Object.values(focusByDay).reduce((sum, value) => sum + value, 0);

  /* ---------- 3. Wheel of life (time per project) ---------- */
  /**
   * Habits are materialized as a series of dates ahead (one task per date).
   * Counting every copy would multiply the estimate (e.g. 15 × 60 min). Keep
   * only ONE representative per series — the one that best reflects the habit:
   * the nearest occurrence with actual time if any, otherwise the first one.
   */
  const habitSeriesRepresentatives = (() => {
    const reps = new Map<string, Task>();
    tasks.forEach((task) => {
      if (task.type !== 'HABIT' || !task.seriesId) return;
      const seriesId = task.seriesId;
      const current = reps.get(seriesId);
      if (!current) {
        reps.set(seriesId, task);
        return;
      }
      /** Prefer an occurrence with tracked time; otherwise keep the earliest. */
      if (!current.actualMinutes && task.actualMinutes) reps.set(seriesId, task);
    });
    return reps;
  })();

  /**
   * Minutes per project: actual time when tracked, otherwise the estimate.
   * Habits contribute only their series representative (one entry per habit).
   */
  const minutesByProject = projects.map((project) => {
    const minutes = tasks
      .filter(
        (task) =>
          getTaskProjectIds(task).includes(project.id) &&
          (task.type !== 'HABIT' || (task.seriesId !== undefined && habitSeriesRepresentatives.get(task.seriesId) === task))
      )
      .reduce((sum, task) => sum + (task.actualMinutes ?? task.estimatedMinutes ?? 0), 0);
    return { project, minutes };
  });
  const wheelSlices = minutesByProject
    .filter(({ minutes }) => minutes > 0)
    .map(({ project, minutes }) => ({
      label: project.name,
      value: minutes,
      color: PROJECT_COLOR_HEX[project.color],
    }));
  const restProject = projects.find((project) => project.emoji === '🌴');
  const restMinutes = restProject
    ? minutesByProject.find(({ project }) => project.id === restProject.id)?.minutes ?? 0
    : -1;

  /* ---------- 4. Estimation reality (planned vs actual) ---------- */
  /**
   * Same series dedupe: a habit's estimate is per occurrence, so comparing
   * all materialized copies would inflate the totals. Keep one per series.
   */
  const tracked = tasks
    .filter(
      (task) =>
        task.estimatedMinutes !== undefined &&
        task.estimatedMinutes > 0 &&
        (task.actualMinutes ?? 0) > 0
    )
    .filter(
      (task) =>
        task.type !== 'HABIT' ||
          (task.seriesId !== undefined && habitSeriesRepresentatives.get(task.seriesId) === task)
    );
  const estimatedTotal = tracked.reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);
  const actualTotal = tracked.reduce((sum, task) => sum + (task.actualMinutes ?? 0), 0);
  const deviationPct =
    estimatedTotal > 0 ? Math.round(((actualTotal - estimatedTotal) / estimatedTotal) * 100) : 0;

  /* ---------- 5. Finance (when the Budget module is enabled) ---------- */
  /** Wallet lookup to convert each transaction into UAH. */
  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  /** Income and expenses per day over the last 7 days, in UAH. */
  const cashByDay = last7Days.map((day) => {
    let income = 0;
    let expenses = 0;
    transactions.forEach((tx) => {
      if (tx.at.slice(0, 10) !== day) return;
      const uah = toUAH(Math.abs(tx.amount), walletById(tx.walletId)?.currency ?? 'UAH', rates);
      if (tx.amount >= 0) income += uah;
      else expenses += uah;
    });
    return { income: Math.round(income), expenses: Math.round(expenses) };
  });

  /** Spending by category this month, in UAH. */
  const monthKey = toDateString(new Date()).slice(0, 7);
  const categoryTotals = new Map<string, number>();
  transactions.forEach((tx) => {
    if (tx.amount >= 0 || tx.at.slice(0, 7) !== monthKey) return;
    const uah = toUAH(-tx.amount, walletById(tx.walletId)?.currency ?? 'UAH', rates);
    categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + uah);
  });
  const CATEGORY_COLORS: Record<string, string> = {
    'finance.category.food': '#C7EA46',
    'finance.category.coffee': '#BF7CE8',
    'finance.category.transport': '#1ABC9C',
    'finance.category.tech': '#60A5FA',
    'finance.category.entertainment': '#F472B6',
    'finance.category.health': '#FDE88A',
    'finance.category.taxes': '#FCA5A5',
    'finance.category.other': '#A1A1AA',
  };
  const categorySlices = [...categoryTotals.entries()].map(([key, value]) => ({
    label: t(key),
    value: Math.round(value),
    color: CATEGORY_COLORS[key] ?? '#A1A1AA',
  }));

  /** Monthly totals (1st of this month → now), in UAH. */
  let monthIncome = 0;
  let monthExpenses = 0;
  transactions.forEach((tx) => {
    if (tx.at.slice(0, 7) !== monthKey) return;
    const uah = toUAH(Math.abs(tx.amount), walletById(tx.walletId)?.currency ?? 'UAH', rates);
    if (tx.amount >= 0) monthIncome += uah;
    else monthExpenses += uah;
  });

  /* ---------- 6. Goal progress ---------- */
  const tasksByProject = (projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));
  const goalRows = goals.map((goal) => ({
    goal,
    progress: goalProgress(goal.projectIds, tasksByProject),
  }));

  /** Overall empty state: nothing to visualize yet. */
  const hasAnyData =
    completionByWeekday.some((value) => value > 0) ||
    totalSessions > 0 ||
    wheelSlices.length > 0 ||
    tracked.length > 0 ||
    goalRows.length > 0 ||
    transactions.length > 0;

  const cardClass = 'bg-magy-surface border-magy-border text-magy-text';
  const cardTitleClass = 'text-base font-heading flex items-center gap-2';

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('analytics.title')}</h2>
        <p className="text-xs text-magy-muted mt-1">{t('analytics.subtitle')}</p>
      </div>

      {!hasAnyData ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <BarChart3Icon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('analytics.empty')}</p>
          <p className="text-xs text-magy-muted max-w-sm">{t('analytics.emptyHint')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Completion rate */}
          <Card className={cardClass}>
            <CardHeader>
              <CardTitle className={cardTitleClass}>
                <BarChart3Icon className="size-4 text-magy-lime-text" />
                {t('analytics.completion.title')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BarChart
                data={WEEKDAY_ORDER.map((index) => ({
                  label: t(`weekday.${WEEKDAY_KEYS[index]}`),
                  value: completionByWeekday[index],
                  color: 'var(--color-magy-violet-primary, #BF7CE8)',
                }))}
              />
              <p className="text-xs text-magy-muted mt-3">
                {t('analytics.completion.total', {
                  total: completionByWeekday.reduce((sum, value) => sum + value, 0),
                })}
              </p>
            </CardContent>
          </Card>

          {/* Focus hours — only when the Pomodoro module is enabled */}
          {modules.pomodoro && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <TimerIcon className="size-4 text-magy-teal-text" />
                  {t('analytics.focus.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {totalSessions === 0 ? (
                  <p className="text-sm text-magy-muted">{t('analytics.focus.empty')}</p>
                ) : (
                  <>
                    <BarChart data={focusData} />
                    <p className="text-xs text-magy-muted mt-3">
                      {t('analytics.focus.summary', {
                        sessions: totalSessions,
                        hours: formatMinutes(totalFocusMinutes),
                      })}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Wheel of life — only when the Projects module is enabled */}
          {modules.projects && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <CircleGaugeIcon className="size-4 text-magy-violet-text" />
                  {t('analytics.wheel.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {wheelSlices.length === 0 ? (
                  <p className="text-sm text-magy-muted">{t('analytics.wheel.empty')}</p>
                ) : (
                  <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                    <Donut slices={wheelSlices} size={140}>
                      <span className="text-lg font-heading text-magy-text text-center">
                        {formatMinutes(wheelSlices.reduce((sum, slice) => sum + slice.value, 0))}
                      </span>
                    </Donut>
                    <div className="flex flex-col gap-1.5 min-w-0">
                      {wheelSlices.map((slice) => (
                        <div key={slice.label} className="flex items-center gap-2 text-xs">
                          <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                          <span className="text-magy-text truncate">{slice.label}</span>
                          <span className="text-magy-muted ml-auto shrink-0">{formatMinutes(slice.value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {restProject && restMinutes === 0 && (
                  <p className="text-xs text-magy-warning-text mt-3 bg-magy-warning/10 border border-magy-warning/30 rounded-md px-3 py-2">
                    {t('analytics.wheel.restTip')}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Estimation reality */}
          <Card className={cardClass}>
            <CardHeader>
              <CardTitle className={cardTitleClass}>
                <ScaleIcon className="size-4 text-magy-warning-text" />
                {t('analytics.estimate.title')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tracked.length === 0 ? (
                <p className="text-sm text-magy-muted">{t('analytics.estimate.empty')}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-xs text-magy-muted">{t('analytics.estimate.planned')}</p>
                      <p className="text-lg font-heading text-magy-text">{formatMinutes(estimatedTotal)}</p>
                    </div>
                    <Clock3Icon className="size-5 text-magy-muted shrink-0" />
                    <div className="flex-1 text-right">
                      <p className="text-xs text-magy-muted">{t('analytics.estimate.actual')}</p>
                      <p className="text-lg font-heading text-magy-text">{formatMinutes(actualTotal)}</p>
                    </div>
                  </div>
                  <p className="text-sm text-magy-text">
                    {deviationPct > 5
                      ? t('analytics.estimate.over', { pct: deviationPct })
                      : deviationPct < -5
                        ? t('analytics.estimate.under', { pct: Math.abs(deviationPct) })
                        : t('analytics.estimate.accurate')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Finance — only when the Budget module is enabled */}
          {modules.budget && transactions.length > 0 && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <WalletIcon className="size-4 text-magy-lime-text" />
                  {t('analytics.finance.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2">
                    <p className="text-[10px] uppercase text-magy-muted">{t('analytics.finance.monthIncome')}</p>
                    <p className="text-lg font-heading text-magy-teal-text">{formatUAH(Math.round(monthIncome))}</p>
                  </div>
                  <div className="rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2">
                    <p className="text-[10px] uppercase text-magy-muted">{t('analytics.finance.monthExpenses')}</p>
                    <p className="text-lg font-heading text-magy-error-text">{formatUAH(Math.round(monthExpenses))}</p>
                  </div>
                </div>
                <p className="text-xs text-magy-muted mb-2">{t('analytics.finance.cashflow')}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] text-magy-muted mb-1">{t('analytics.finance.income')}</p>
                    <BarChart
                      data={last7Days.map((_, index) => ({
                        label: focusData[index]?.label ?? '',
                        value: Math.round(cashByDay[index].income),
                        color: 'var(--color-magy-teal-primary, #1ABC9C)',
                      }))}
                      height={110}
                    />
                  </div>
                  <div>
                    <p className="text-[10px] text-magy-muted mb-1">{t('analytics.finance.expenses')}</p>
                    <BarChart
                      data={last7Days.map((_, index) => ({
                        label: focusData[index]?.label ?? '',
                        value: Math.round(cashByDay[index].expenses),
                        color: 'var(--color-magy-error, #FFCACA)',
                      }))}
                      height={110}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Spending by category — only when the Budget module is enabled */}
          {modules.budget && categorySlices.length > 0 && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <CircleGaugeIcon className="size-4 text-magy-teal-text" />
                  {t('analytics.finance.categories')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                  <Donut slices={categorySlices} size={140}>
                    <span className="text-lg font-heading text-magy-text text-center">
                      {formatUAH(Math.round(categorySlices.reduce((sum, s) => sum + s.value, 0)))}
                    </span>
                  </Donut>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    {categorySlices.map((slice) => (
                      <div key={slice.label} className="flex items-center gap-2 text-xs">
                        <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                        <span className="text-magy-text truncate">{slice.label}</span>
                        <span className="text-magy-muted ml-auto shrink-0">{formatUAH(slice.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Goal progress — only when the Goals module is enabled */}
          {modules.goals && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <TargetIcon className="size-4 text-magy-lime-text" />
                  {t('analytics.goals.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {goalRows.length === 0 ? (
                  <p className="text-sm text-magy-muted">{t('analytics.goals.empty')}</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {goalRows.map(({ goal, progress }) => (
                      <div key={goal.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-magy-text truncate">{goal.title}</span>
                          <span className="text-magy-muted shrink-0">{progress}%</span>
                        </div>
                        <ProgressBar
                          value={progress}
                          color="var(--color-magy-lime-primary, #C7EA46)"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
