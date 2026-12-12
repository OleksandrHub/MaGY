import type { ReactNode } from 'react';
import type { Task } from '@/modules/tasks/types';
import type { Goal } from '@/types/schema';
import type { Project } from '@/modules/projects/types';

// #region Types

export interface BarDatum {
  label: string;
  value: number;
  color: string;
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export interface LegendRow {
  label: string;
  value: number;
  color: string;
}

export interface DayHours {
  label: string;
  hours: number;
}

export interface SphereSlice extends DonutSlice {
  hours: number;
  share: number;
}

export interface SphereTotals {
  loggedMinutes: number;
  plannedMinutes: number;
  sleepMinutes: number;
  totalMinutes: number;
  perDayMinutes: number;
  freeMinutes: number;
  days: number;
}

export interface SphereBreakdown {
  byProject: Map<string, number>;
  loggedMinutes: number;
  plannedMinutes: number;
}

export interface FocusSummary {
  data: BarDatum[];
  sessions: number;
  totalMinutes: number;
}

export interface EstimateSummary {
  tracked: Task[];
  estimatedTotal: number;
  actualTotal: number;
  deviationPct: number;
}

export interface SphereSummary {
  slices: SphereSlice[];
  totals: SphereTotals;
  period: SpherePeriod;
  isDaily: boolean;
  hasData: boolean;
  restIsEmpty: boolean;
}

export interface StreakSummary {
  best: number;
  active: number;
  topTitle: string;
}

export interface MomentumSummary {
  thisWeek: number;
  lastWeek: number;
  deltaPct: number;
  postponed: number;
}

export interface PrioritySummary {
  slices: DonutSlice[];
  total: number;
}

export interface CashDay {
  income: number;
  expenses: number;
}

export interface FinanceSummary {
  cashByDay: CashDay[];
  categorySlices: DonutSlice[];
  monthIncome: number;
  monthExpenses: number;
}

export interface GoalRow {
  goal: Goal;
  progress: number;
}

// #endregion

// #region Props

export interface BarChartProps {
  data: BarDatum[];
  height?: number;
}

export interface DonutProps {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  children?: ReactNode;
}

export interface ProgressBarProps {
  value: number;
  color: string;
}

export interface ChartCardProps {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}

export interface LegendProps {
  rows: LegendRow[];
  format: (value: number) => string;
}

export interface DonutWithLegendProps {
  slices: DonutSlice[];
  center: ReactNode;
  format: (value: number) => string;
}

export interface StatPairProps {
  leftLabel: string;
  leftValue: string;
  rightLabel: string;
  rightValue: string;
  icon: ReactNode;
}

export interface DayBarsProps {
  days: DayHours[];
}

export interface CompletionSectionProps {
  byWeekday: number[];
}

export interface FocusSectionProps {
  summary: FocusSummary;
}

export interface SphereSectionProps {
  summary: SphereSummary;
  period: SpherePeriod;
  onPeriodChange: (period: SpherePeriod) => void;
  sleepMinutes: number;
  loggedSleepMinutes: number | null;
  onSleepChange: (minutes: number) => void;
}

export interface SleepInputProps {
  minutes: number;
  onChange: (minutes: number) => void;
}

export interface SphereSleep {
  minutes: number;
  label: string;
}

export interface PeriodSwitchProps {
  value: SpherePeriod;
  onChange: (period: SpherePeriod) => void;
}

export interface EstimateSectionProps {
  summary: EstimateSummary;
}

export interface StreakSectionProps {
  summary: StreakSummary;
}

export interface MomentumSectionProps {
  summary: MomentumSummary;
}

export interface PrioritySectionProps {
  summary: PrioritySummary;
}

export interface FinanceSectionProps {
  summary: FinanceSummary;
  dayLabels: string[];
}

export interface CategorySectionProps {
  slices: DonutSlice[];
}

export interface GoalsSectionProps {
  rows: GoalRow[];
}

// #endregion

// #region Constants

export const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

export const WINDOW_DAYS = 7;

export type SpherePeriod = (typeof SpherePeriod)[keyof typeof SpherePeriod];

export const SpherePeriod = {
  Week: 'week',
  Month: 'month',
  All: 'all',
} as const;

export const SPHERE_PERIODS = [SpherePeriod.Week, SpherePeriod.Month, SpherePeriod.All] as const;

export const SPHERE_PERIOD_DAYS: Record<SpherePeriod, number> = {
  [SpherePeriod.Week]: 7,
  [SpherePeriod.Month]: 30,
  [SpherePeriod.All]: 0,
};

export const SPHERE_PERIOD_LABEL_KEY: Record<SpherePeriod, string> = {
  [SpherePeriod.Week]: 'analytics.wheel.period.week',
  [SpherePeriod.Month]: 'analytics.wheel.period.month',
  [SpherePeriod.All]: 'analytics.wheel.period.all',
};

export const MINUTES_PER_HOUR = 60;

export const HOURS_PER_DAY = 24;

export const MINUTES_PER_DAY = MINUTES_PER_HOUR * HOURS_PER_DAY;

export const DEVIATION_TOLERANCE_PCT = 5;

export const REST_PROJECT_EMOJI = '🌴';

export const HABIT_TYPE = 'HABIT';

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';

export const CARD_TITLE_CLASS = 'text-base font-heading flex items-center gap-2';

export const STAT_BOX_CLASS =
  'rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2';

export const CHART_COLOR = {
  Completion: 'var(--color-magy-violet-primary, #BF7CE8)',
  Focus: 'var(--color-magy-lime-primary, #C7EA46)',
  Income: 'var(--color-magy-teal-primary, #1ABC9C)',
  Expenses: 'var(--color-magy-error, #FFCACA)',
  Goal: 'var(--color-magy-lime-primary, #C7EA46)',
  Free: 'var(--color-magy-surface-2, #3A3A3A)',
  Sleep: '#6C7BD9',
} as const;

export const PRIORITY_COLOR = {
  HIGH: '#FCA5A5',
  MEDIUM: '#FDE88A',
  LOW: '#1ABC9C',
} as const;

export const PRIORITY_LABEL_KEY = {
  HIGH: 'create.priority.high',
  MEDIUM: 'create.priority.medium',
  LOW: 'create.priority.low',
} as const;

export const CATEGORY_COLORS: Record<string, string> = {
  'finance.category.food': '#C7EA46',
  'finance.category.coffee': '#BF7CE8',
  'finance.category.transport': '#1ABC9C',
  'finance.category.tech': '#60A5FA',
  'finance.category.entertainment': '#F472B6',
  'finance.category.health': '#FDE88A',
  'finance.category.taxes': '#FCA5A5',
  'finance.category.housing': '#FDBA74',
  'finance.category.investment': '#5EEAD4',
  'finance.category.other': '#A1A1AA',
};

export const FALLBACK_CATEGORY_COLOR = '#A1A1AA';

export const CUSTOM_CATEGORY_COLORS = ['#38BDF8', '#FB923C', '#A78BFA', '#34D399', '#F87171', '#FACC15', '#E879F9', '#2DD4BF'];

export const DEFAULT_CURRENCY = 'UAH';

export const DONUT_SIZE = 140;

export const BAR_HEIGHT = 140;

export const CASH_BAR_HEIGHT = 110;

// #endregion

// #region Insights

export type InsightTone = 'good' | 'warn' | 'info';

export interface Insight {
  tone: InsightTone;
  text: string;
  hint?: string;
}

export interface InsightsSectionProps {
  completion: number[];
  momentum: MomentumSummary;
  estimate: EstimateSummary;
  streaks: StreakSummary;
  finance: FinanceSummary;
  lowestGoal?: { title: string; progress: number };
}

// #endregion

export const NO_PROJECT_ID = '';

export interface PlanFact {
  plannedMinutes: number;
  actualMinutes: number;
}

export interface ProjectPlanFact extends PlanFact {
  projectId: string;
  project?: Project;
  targetMinutes: number;
}

export interface DayPlanFact extends PlanFact {
  date: string;
}

export interface WeekPlanFact {
  days: DayPlanFact[];
  projects: ProjectPlanFact[];
  total: PlanFact;
}

