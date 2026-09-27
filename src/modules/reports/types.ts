import type { DateRange } from '@/utils/dateRange';
import type { Subtask } from '@/modules/tasks/types';

// #region Types

export type ReportScope = (typeof ReportScope)[keyof typeof ReportScope];

export type ReportPeriod = (typeof ReportPeriod)[keyof typeof ReportPeriod];

export type ReportTaskState = (typeof ReportTaskState)[keyof typeof ReportTaskState];

export interface ReportTaskRow {
  id: string;
  title: string;
  projectNames: string[];
  state: ReportTaskState;
  dueDate?: string;
  completedAt?: string;
  subtasks: Subtask[];
  subtasksDone: number;
  loggedMinutes: number;
  estimatedMinutes: number;
}

export interface ReportProjectTime {
  name: string;
  minutes: number;
}

export interface ReportTasks {
  completed: ReportTaskRow[];
  open: ReportTaskRow[];
  overdue: ReportTaskRow[];
  subtasksDone: number;
  subtasksTotal: number;
  loggedMinutes: number;
  timeByProject: ReportProjectTime[];
}

export interface ReportGoalRow {
  id: string;
  title: string;
  progress: number;
  targetDate?: string;
  milestonesDone: string[];
  milestonesDue: string[];
}

export interface ReportCategoryTotal {
  category: string;
  total: number;
}

export interface ReportBudget {
  income: number;
  expenses: number;
  count: number;
  byCategory: ReportCategoryTotal[];
}

export interface ReportData {
  range: DateRange;
  scope: ReportScope;
  subject: string;
  tasks?: ReportTasks;
  goals?: ReportGoalRow[];
  budget?: ReportBudget;
}

export interface ReportSelection {
  scope: ReportScope;
  targetId: string;
  period: ReportPeriod;
  custom: DateRange;
}

export interface ReportTargetOption {
  id: string;
  label: string;
}

export interface ReportControlsProps {
  selection: ReportSelection;
  targets: ReportTargetOption[];
  scopes: ReportScope[];
  onChange: (selection: ReportSelection) => void;
}

export interface ReportTasksSectionProps {
  tasks: ReportTasks;
}

export interface ReportTaskListProps {
  title: string;
  rows: ReportTaskRow[];
}

export interface ReportGoalsSectionProps {
  goals: ReportGoalRow[];
}

export interface ReportBudgetSectionProps {
  budget: ReportBudget;
}

export interface ReportSummaryTile {
  key: string;
  label: string;
  value: string;
  tone: string;
}

export interface ReportSummaryProps {
  report: ReportData;
}

// #endregion

// #region Constants

export const ReportScope = {
  All: 'all',
  Project: 'project',
  Goal: 'goal',
  Task: 'task',
  Budget: 'budget',
} as const;

export const ReportPeriod = {
  ThisWeek: 'thisWeek',
  ThisMonth: 'thisMonth',
  LastMonth: 'lastMonth',
  Last30Days: 'last30',
  ThisYear: 'thisYear',
  Custom: 'custom',
} as const;

export const ReportTaskState = {
  Completed: 'completed',
  Open: 'open',
  Overdue: 'overdue',
} as const;

export const REPORT_SCOPE_LABEL_KEY: Record<ReportScope, string> = {
  [ReportScope.All]: 'reports.scope.all',
  [ReportScope.Project]: 'reports.scope.project',
  [ReportScope.Goal]: 'reports.scope.goal',
  [ReportScope.Task]: 'reports.scope.task',
  [ReportScope.Budget]: 'reports.scope.budget',
};

export const REPORT_PERIODS: ReportPeriod[] = [
  ReportPeriod.ThisWeek,
  ReportPeriod.ThisMonth,
  ReportPeriod.LastMonth,
  ReportPeriod.Last30Days,
  ReportPeriod.ThisYear,
  ReportPeriod.Custom,
];

export const REPORT_PERIOD_LABEL_KEY: Record<ReportPeriod, string> = {
  [ReportPeriod.ThisWeek]: 'reports.period.thisWeek',
  [ReportPeriod.ThisMonth]: 'reports.period.thisMonth',
  [ReportPeriod.LastMonth]: 'reports.period.lastMonth',
  [ReportPeriod.Last30Days]: 'reports.period.last30',
  [ReportPeriod.ThisYear]: 'reports.period.thisYear',
  [ReportPeriod.Custom]: 'reports.period.custom',
};

export const SCOPES_WITH_TARGET: ReportScope[] = [
  ReportScope.Project,
  ReportScope.Goal,
  ReportScope.Task,
];

export const REPORT_FILE_PREFIX = 'magy-report';

export const LAST_30_DAYS_OFFSET = 29;

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';

export const CARD_TITLE_CLASS = 'text-base font-heading flex items-center gap-2';

// #endregion
