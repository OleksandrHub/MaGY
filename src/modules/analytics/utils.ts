import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import type { Currency, Project, Transaction, Wallet } from '@/types/schema';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { toUAH, type ExchangeRates } from '@/modules/budget/store/useBudgetStore';
import { parseDateString, addDays, toDateString } from '@/modules/tasks/dateUtils';
import { localeFor } from '@/lib/formatDateTime';
import {
  CATEGORY_COLORS,
  CHART_COLOR,
  CUSTOM_CATEGORY_COLORS,
  DEFAULT_CURRENCY,
  DEVIATION_TOLERANCE_PCT,
  FALLBACK_CATEGORY_COLOR,
  HABIT_TYPE,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  PRIORITY_COLOR,
  REST_PROJECT_EMOJI,
  SPHERE_PERIOD_DAYS,
  WEEKDAY_ORDER,
  WINDOW_DAYS,
} from './types';
import type {
  BarDatum,
  DonutSlice,
  EstimateSummary,
  FinanceSummary,
  FocusSummary,
  MomentumSummary,
  PrioritySummary,
  SphereBreakdown,
  SpherePeriod,
  SphereSleep,
  SphereSlice,
  SphereSummary,
  StreakSummary,
} from './types';

// #region Internal helpers

const mondayFirst = (date: Date): number => (date.getDay() + 6) % 7;

const dayOf = (iso: string): string => String(iso).slice(0, 10);

const round1 = (value: number): number => Math.round(value * 10) / 10;

const isSeriesRepresentative = (task: Task, reps: Map<string, Task>): boolean =>
  task.type !== HABIT_TYPE ||
  (task.seriesId !== undefined && reps.get(task.seriesId) === task);

// #endregion

// #region Public API

export const lastDays = (count: number = WINDOW_DAYS): string[] => {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => toDateString(addDays(today, index - count + 1)));
};

export const dayLabels = (days: string[], language: string): string[] =>
  days.map((day) => parseDateString(day).toLocaleDateString(localeFor(language), { weekday: 'short' }));

export const formatMinutes = (minutes: number): string => {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const rest = total % MINUTES_PER_HOUR;
  if (hours === 0) return `${rest}m`;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

export const formatHours = (minutes: number): string => `${round1(minutes / MINUTES_PER_HOUR)} h`;

export const seriesRepresentatives = (tasks: Task[]): Map<string, Task> => {
  const reps = new Map<string, Task>();
  tasks.forEach((task) => {
    if (task.type !== HABIT_TYPE || !task.seriesId) return;
    const current = reps.get(task.seriesId);
    if (!current) {
      reps.set(task.seriesId, task);
      return;
    }
    if (!current.actualMinutes && task.actualMinutes) reps.set(task.seriesId, task);
  });
  return reps;
};

export const completionByWeekday = (tasks: Task[]): number[] => {
  const counts = WEEKDAY_ORDER.map(() => 0);
  tasks.forEach((task) => {
    if (!task.isCompleted || !task.completedAt) return;
    counts[mondayFirst(parseDateString(task.completedAt))] += 1;
  });
  return counts;
};

export const focusSummary = (tasks: Task[], days: string[], labels: string[]): FocusSummary => {
  const seen = new Set<string>();
  const byDay: Record<string, number> = {};
  let sessions = 0;
  let totalMinutes = 0;

  tasks.forEach((task) => {
    (task.timeLog ?? []).forEach((entry) => {
      const key = `${task.seriesId ?? task.id}:${entry.at}:${entry.minutes}`;
      if (seen.has(key)) return;
      seen.add(key);
      sessions += 1;
      totalMinutes += entry.minutes;
      const day = dayOf(entry.at);
      byDay[day] = (byDay[day] ?? 0) + entry.minutes;
    });
  });

  const data: BarDatum[] = days.map((day, index) => ({
    label: labels[index] ?? '',
    value: round1((byDay[day] ?? 0) / MINUTES_PER_HOUR),
    color: CHART_COLOR.Focus,
  }));

  return { data, sessions, totalMinutes };
};

export const taskPlannedDay = (task: Task): string | undefined =>
  task.completedAt ?? task.dueDate;

export const sphereMinutesByProject = (
  tasks: Task[],
  projects: Project[],
  since: string,
  today: string
): SphereBreakdown => {
  const byProject = new Map<string, number>();
  const seen = new Set<string>();
  let loggedMinutes = 0;
  let plannedMinutes = 0;

  const add = (projectIds: string[], minutes: number) => {
    projectIds.forEach((projectId) => {
      byProject.set(projectId, (byProject.get(projectId) ?? 0) + minutes);
    });
  };

  tasks.forEach((task) => {
    const projectIds = getTaskProjectIds(task);
    if (projectIds.length === 0) return;

    let logged = 0;
    (task.timeLog ?? []).forEach((entry) => {
      const key = `${task.seriesId ?? task.id}:${entry.at}:${entry.minutes}`;
      if (seen.has(key)) return;
      seen.add(key);
      const day = dayOf(entry.at);
      if (since && day < since) return;
      if (day > today) return;
      logged += entry.minutes;
    });

    if (logged > 0) {
      loggedMinutes += logged;
      add(projectIds, logged);
      return;
    }

    const planned = task.estimatedMinutes ?? 0;
    if (planned <= 0) return;

    const day = taskPlannedDay(task);
    if (!day) return;
    if (since && day < since) return;
    if (day > today) return;

    plannedMinutes += planned;
    add(projectIds, planned);
  });

  projects.forEach((project) => {
    if (!byProject.has(project.id)) byProject.set(project.id, 0);
  });

  return { byProject, loggedMinutes, plannedMinutes };
};

export const sphereSummary = (
  tasks: Task[],
  projects: Project[],
  period: SpherePeriod,
  sleep: SphereSleep
): SphereSummary => {
  const spanDays = SPHERE_PERIOD_DAYS[period];
  const window = lastDays(spanDays > 0 ? spanDays : 1);
  const since = spanDays > 0 ? window[0] : '';
  const today = window[window.length - 1];
  const { byProject, loggedMinutes, plannedMinutes } = sphereMinutesByProject(
    tasks,
    projects,
    since,
    today
  );
  const totalMinutes = loggedMinutes + plannedMinutes;

  const isDaily = spanDays > 0;
  const days = spanDays > 0 ? spanDays : 1;
  const sleepMinutes = isDaily ? sleep.minutes : 0;
  const perDayMinutes = isDaily ? totalMinutes / days + sleepMinutes : totalMinutes;
  const scale = isDaily ? MINUTES_PER_DAY : totalMinutes || 1;

  const slices: SphereSlice[] = projects
    .map((project) => ({ project, minutes: byProject.get(project.id) ?? 0 }))
    .filter(({ minutes }) => minutes > 0)
    .map(({ project, minutes }) => {
      const shown = isDaily ? minutes / days : minutes;
      return {
        label: project.name,
        value: shown,
        hours: round1(shown / MINUTES_PER_HOUR),
        share: Math.round((shown / scale) * 100),
        color: PROJECT_COLOR_HEX[project.color],
      };
    })
    .sort((a, b) => b.value - a.value);

  if (sleepMinutes > 0) {
    slices.unshift({
      label: sleep.label,
      value: sleepMinutes,
      hours: round1(sleepMinutes / MINUTES_PER_HOUR),
      share: Math.round((sleepMinutes / MINUTES_PER_DAY) * 100),
      color: CHART_COLOR.Sleep,
    });
  }

  const restProject = projects.find((project) => project.emoji === REST_PROJECT_EMOJI);
  const restMinutes = restProject ? (byProject.get(restProject.id) ?? 0) : -1;

  return {
    slices,
    totals: {
      loggedMinutes,
      plannedMinutes,
      sleepMinutes,
      totalMinutes,
      perDayMinutes,
      freeMinutes: Math.max(0, MINUTES_PER_DAY - perDayMinutes),
      days,
    },
    period,
    isDaily,
    hasData: totalMinutes > 0 || sleepMinutes > 0,
    restIsEmpty: restMinutes === 0,
  };
};

export const sphereDonutSlices = (summary: SphereSummary): DonutSlice[] => {
  const slices = summary.slices.map(({ label, value, color }) => ({ label, value, color }));
  if (!summary.isDaily || summary.totals.freeMinutes <= 0) return slices;
  return [...slices, { label: '', value: summary.totals.freeMinutes, color: CHART_COLOR.Free }];
};

export const isDayFull = (summary: SphereSummary): boolean =>
  summary.isDaily && summary.totals.freeMinutes <= 0;

export const dayFillPercent = (summary: SphereSummary): number =>
  Math.min(100, Math.round((summary.totals.perDayMinutes / MINUTES_PER_DAY) * 100));

export const freeHours = (summary: SphereSummary): number =>
  round1(summary.totals.freeMinutes / MINUTES_PER_HOUR);

export const totalHours = (summary: SphereSummary): number =>
  round1(summary.totals.totalMinutes / MINUTES_PER_HOUR);

export const plannedHours = (summary: SphereSummary): number =>
  round1(summary.totals.plannedMinutes / MINUTES_PER_HOUR);

export const hasPlannedShare = (summary: SphereSummary): boolean =>
  summary.totals.plannedMinutes > 0;

export const perDayHours = (summary: SphereSummary): number =>
  round1(summary.totals.perDayMinutes / MINUTES_PER_HOUR);

export const estimateSummary = (tasks: Task[], reps: Map<string, Task>): EstimateSummary => {
  const tracked = tasks.filter(
    (task) =>
      task.estimatedMinutes !== undefined &&
      task.estimatedMinutes > 0 &&
      (task.actualMinutes ?? 0) > 0 &&
      isSeriesRepresentative(task, reps)
  );
  const estimatedTotal = tracked.reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);
  const actualTotal = tracked.reduce((sum, task) => sum + (task.actualMinutes ?? 0), 0);
  const deviationPct =
    estimatedTotal > 0 ? Math.round(((actualTotal - estimatedTotal) / estimatedTotal) * 100) : 0;
  return { tracked, estimatedTotal, actualTotal, deviationPct };
};

export const isOverEstimate = (pct: number): boolean => pct > DEVIATION_TOLERANCE_PCT;

export const isUnderEstimate = (pct: number): boolean => pct < -DEVIATION_TOLERANCE_PCT;

export const streakSummary = (tasks: Task[], reps: Map<string, Task>): StreakSummary => {
  let best = 0;
  let active = 0;
  let topTitle = '';
  reps.forEach((task) => {
    const streak = task.streak ?? 0;
    if (streak > 0) active += 1;
    if (streak > best) {
      best = streak;
      topTitle = task.title;
    }
  });
  if (reps.size === 0) {
    tasks.forEach((task) => {
      const streak = task.streak ?? 0;
      if (streak > best) {
        best = streak;
        topTitle = task.title;
      }
    });
  }
  return { best, active, topTitle };
};

export const momentumSummary = (tasks: Task[]): MomentumSummary => {
  const window = lastDays(WINDOW_DAYS * 2);
  const recent = new Set(window.slice(WINDOW_DAYS));
  const previous = new Set(window.slice(0, WINDOW_DAYS));

  let thisWeek = 0;
  let lastWeek = 0;
  let postponed = 0;

  tasks.forEach((task) => {
    postponed += task.postponeCount ?? 0;
    if (!task.isCompleted || !task.completedAt) return;
    const day = dayOf(task.completedAt);
    if (recent.has(day)) thisWeek += 1;
    else if (previous.has(day)) lastWeek += 1;
  });

  const deltaPct = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : 0;
  return { thisWeek, lastWeek, deltaPct, postponed };
};

const customCategoryColor = (key: string): string => {
  if (!key.startsWith('custom:')) return FALLBACK_CATEGORY_COLOR;
  const hash = [...key].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 0);
  return CUSTOM_CATEGORY_COLORS[hash % CUSTOM_CATEGORY_COLORS.length];
};

export const financeSummary = (
  transactions: Transaction[],
  wallets: Wallet[],
  rates: ExchangeRates,
  days: string[],
  label: (key: string) => string
): FinanceSummary => {
  const currencyOf = (walletId: string): Currency =>
    wallets.find((wallet) => wallet.id === walletId)?.currency ?? DEFAULT_CURRENCY;
  const inUAH = (tx: Transaction): number =>
    toUAH(Math.abs(tx.amount), currencyOf(tx.walletId), rates);

  const cashByDay = days.map((day) => {
    let income = 0;
    let expenses = 0;
    transactions.forEach((tx) => {
      if (dayOf(tx.at) !== day) return;
      if (tx.amount >= 0) income += inUAH(tx);
      else expenses += inUAH(tx);
    });
    return { income: Math.round(income), expenses: Math.round(expenses) };
  });

  const monthKey = toDateString(new Date()).slice(0, 7);
  const categoryTotals = new Map<string, number>();
  let monthIncome = 0;
  let monthExpenses = 0;

  transactions.forEach((tx) => {
    if (tx.at.slice(0, 7) !== monthKey) return;
    const uah = inUAH(tx);
    if (tx.amount >= 0) {
      monthIncome += uah;
      return;
    }
    monthExpenses += uah;
    categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + uah);
  });

  const categorySlices = [...categoryTotals.entries()].map(([key, value]) => ({
    label: label(key),
    value: Math.round(value),
    color: CATEGORY_COLORS[key] ?? customCategoryColor(key),
  }));

  return {
    cashByDay,
    categorySlices,
    monthIncome: Math.round(monthIncome),
    monthExpenses: Math.round(monthExpenses),
  };
};

export const prioritySummary = (
  tasks: Task[],
  label: (priority: keyof typeof PRIORITY_COLOR) => string
): PrioritySummary => {
  const counts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  tasks.forEach((task) => {
    if (task.isCompleted) return;
    counts[task.priority] += 1;
  });
  const slices = (Object.keys(counts) as (keyof typeof counts)[])
    .filter((priority) => counts[priority] > 0)
    .map((priority) => ({
      label: label(priority),
      value: counts[priority],
      color: PRIORITY_COLOR[priority],
    }));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  return { slices, total };
};

// #endregion
