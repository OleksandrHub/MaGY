import type { ModuleKey } from '@/types/modules';
import type { DateRange } from '@/utils/dateRange';
import type { Subtask } from '@/modules/tasks/types';
import type { BindableTask } from '@/types/taskPicker';

// #region Types

export type ReportScope = (typeof ReportScope)[keyof typeof ReportScope];

export type ReportPeriod = (typeof ReportPeriod)[keyof typeof ReportPeriod];

export type ReportTaskState = (typeof ReportTaskState)[keyof typeof ReportTaskState];

export type ReportFormat = (typeof ReportFormat)[keyof typeof ReportFormat];

export type ReportSection = (typeof ReportSection)[keyof typeof ReportSection];

export type ReportColumn = (typeof ReportColumn)[keyof typeof ReportColumn];

export type ReportLayout = (typeof ReportLayout)[keyof typeof ReportLayout];

export interface ReportOptions {
  sections: Record<ReportSection, boolean>;
  columns: Record<ReportColumn, boolean>;
  layout: ReportLayout;
}

export interface ReportTable {
  section: ReportSection;
  title: string;
  headers: string[];
  rows: string[][];
}

export interface ReportTableCardProps {
  tables: ReportTable[];
  title: string;
}

export interface ReportOptionsState extends ReportOptions {
  toggleSection: (section: ReportSection) => void;
  setSections: (sections: ReportSection[]) => void;
  toggleColumn: (column: ReportColumn) => void;
  setLayout: (layout: ReportLayout) => void;
  resetOptions: () => void;
}

export interface ReportPresetDef {
  key: ReportPreset;
  emoji: string;
  labelKey: string;
  descKey: string;
  scope: ReportScope;
  period: ReportPeriod;
  sections: ReportSection[];
  moduleKey?: ModuleKey;
}

export interface ReportPresetsProps {
  active: ReportPreset | null;
  onApply: (preset: ReportPresetDef) => void;
}

export interface ReportOptionsPanelProps {
  options: ReportOptions;
  onToggleSection: (section: ReportSection) => void;
  onToggleColumn: (column: ReportColumn) => void;
  onLayoutChange: (layout: ReportLayout) => void;
  onReset: () => void;
}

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
  onTime: number;
  late: number;
  timeByProject: ReportProjectTime[];
}

export interface ReportWorkEntry {
  title: string;
  minutes: number;
}

export interface ReportWorkDay {
  id: string;
  date: string;
  title: string;
  entries: ReportWorkEntry[];
  minutes: number;
}

export interface ReportWorkItem {
  title: string;
  minutes: number;
  days: number;
}

export interface ReportWorkLog {
  days: ReportWorkDay[];
  items: ReportWorkItem[];
  minutes: number;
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

export interface ReportHabitRow {
  id: string;
  title: string;
  done: number;
  skipped: number;
  missed: number;
  pending: number;
  rate: number;
  streak: number;
}

export interface ReportNoteRow {
  id: string;
  title: string;
  date: string;
}

export interface ReportNotes {
  created: ReportNoteRow[];
  updated: ReportNoteRow[];
}

export interface ReportTaxes {
  count: number;
  income: number;
  tax: number;
  paid: number;
  unpaid: number;
}

export interface ReportData {
  range: DateRange;
  scope: ReportScope;
  subject: string;
  tasks?: ReportTasks;
  work?: ReportWorkLog;
  habits?: ReportHabitRow[];
  goals?: ReportGoalRow[];
  budget?: ReportBudget;
  taxes?: ReportTaxes;
  notes?: ReportNotes;
}

export interface ReportExport {
  range: DateRange;
  scope: ReportScope;
  subject: string;
  tasks?: {
    completed: Partial<ReportTaskRow>[];
    open: Partial<ReportTaskRow>[];
    overdue: Partial<ReportTaskRow>[];
  };
  timeByProject?: ReportProjectTime[];
  work?: Partial<ReportWorkLog>;
  habits?: Partial<ReportHabitRow>[];
  goals?: Partial<ReportGoalRow>[];
  budget?: Partial<Omit<ReportBudget, 'count'>> & { net?: number };
  taxes?: Partial<Omit<ReportTaxes, 'count'>>;
  notes?: Partial<ReportNotes>;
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
  taskOptions: BindableTask[];
  scopes: ReportScope[];
  onChange: (selection: ReportSelection) => void;
}

export interface ReportHabitsSectionProps {
  habits: ReportHabitRow[];
  options: ReportOptions;
}

export interface ReportNotesSectionProps {
  notes: ReportNotes;
  options: ReportOptions;
}

export interface ReportTaxesSectionProps {
  taxes: ReportTaxes;
  options: ReportOptions;
}

export interface ReportNoteListProps {
  title: string;
  rows: ReportNoteRow[];
  showDate: boolean;
}

export interface ReportTasksSectionProps {
  tasks: ReportTasks;
  options: ReportOptions;
}

export interface ReportTaskListProps {
  title: string;
  rows: ReportTaskRow[];
  options: ReportOptions;
}

export interface ReportWorkSectionProps {
  work: ReportWorkLog;
  options: ReportOptions;
}

export interface ReportGoalsSectionProps {
  goals: ReportGoalRow[];
  options: ReportOptions;
}

export interface ReportBudgetSectionProps {
  budget: ReportBudget;
  options: ReportOptions;
}

export interface ReportSummaryTile {
  key: string;
  label: string;
  value: string;
  tone: string;
}

export interface ReportSummaryProps {
  report: ReportData;
  options: ReportOptions;
}

// #endregion

// #region Constants

export const ReportScope = {
  All: 'all',
  Project: 'project',
  Goal: 'goal',
  Task: 'task',
  Habits: 'habits',
  Notes: 'notes',
  Budget: 'budget',
  Taxes: 'taxes',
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
  [ReportScope.Habits]: 'reports.scope.habits',
  [ReportScope.Notes]: 'reports.scope.notes',
  [ReportScope.Budget]: 'reports.scope.budget',
  [ReportScope.Taxes]: 'reports.scope.taxes',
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

export const ReportFormat = {
  Pdf: 'pdf',
  Markdown: 'md',
  Csv: 'csv',
  Json: 'json',
} as const;

export const REPORT_FORMATS: ReportFormat[] = [
  ReportFormat.Pdf,
  ReportFormat.Markdown,
  ReportFormat.Csv,
  ReportFormat.Json,
];

export const REPORT_FORMAT_LABEL_KEY: Record<ReportFormat, string> = {
  [ReportFormat.Pdf]: 'reports.format.pdf',
  [ReportFormat.Markdown]: 'reports.format.md',
  [ReportFormat.Csv]: 'reports.format.csv',
  [ReportFormat.Json]: 'reports.format.json',
};

export const ReportSection = {
  Summary: 'summary',
  Tasks: 'tasks',
  Work: 'work',
  Time: 'time',
  Habits: 'habits',
  Goals: 'goals',
  Budget: 'budget',
  Taxes: 'taxes',
  Notes: 'notes',
} as const;

export const REPORT_SECTIONS: ReportSection[] = Object.values(ReportSection);

export const REPORT_SECTION_LABEL_KEY: Record<ReportSection, string> = {
  [ReportSection.Summary]: 'reports.summary.title',
  [ReportSection.Tasks]: 'reports.tasks.title',
  [ReportSection.Work]: 'reports.work.title',
  [ReportSection.Time]: 'reports.time.title',
  [ReportSection.Habits]: 'reports.habits.title',
  [ReportSection.Goals]: 'reports.goals.title',
  [ReportSection.Budget]: 'reports.budget.title',
  [ReportSection.Taxes]: 'reports.taxes.title',
  [ReportSection.Notes]: 'reports.notes.title',
};

export const ReportColumn = {
  SummaryCompleted: 'summary.completed',
  SummaryOpen: 'summary.open',
  SummaryOverdue: 'summary.overdue',
  SummaryOnTime: 'summary.onTime',
  SummarySteps: 'summary.steps',
  SummaryTime: 'summary.time',
  SummaryWork: 'summary.work',
  SummaryHabits: 'summary.habits',
  SummaryNotes: 'summary.notes',
  SummaryTaxes: 'summary.taxes',
  SummaryNet: 'summary.net',
  TaskStatus: 'tasks.status',
  TaskProject: 'tasks.project',
  TaskDate: 'tasks.date',
  TaskCompletedOn: 'tasks.completedOn',
  TaskSteps: 'tasks.steps',
  TaskSubtasks: 'tasks.subtasks',
  TaskTime: 'tasks.time',
  TaskEstimate: 'tasks.estimate',
  WorkDays: 'work.days',
  WorkItems: 'work.items',
  WorkUntimed: 'work.untimed',
  TimeShare: 'time.share',
  HabitRate: 'habits.rate',
  HabitDone: 'habits.done',
  HabitMissed: 'habits.missed',
  HabitSkipped: 'habits.skipped',
  HabitPending: 'habits.pending',
  HabitStreak: 'habits.streak',
  GoalProgress: 'goals.progress',
  GoalDeadline: 'goals.deadline',
  GoalMilestones: 'goals.milestones',
  BudgetIncome: 'budget.income',
  BudgetExpenses: 'budget.expenses',
  BudgetNet: 'budget.net',
  BudgetCategories: 'budget.categories',
  TaxIncome: 'taxes.income',
  TaxTax: 'taxes.tax',
  TaxPaid: 'taxes.paid',
  TaxUnpaid: 'taxes.unpaid',
  NoteDate: 'notes.date',
  NoteCreated: 'notes.created',
  NoteUpdated: 'notes.updated',
} as const;

export const REPORT_COLUMNS: ReportColumn[] = Object.values(ReportColumn);

export const SECTION_COLUMNS: Record<ReportSection, ReportColumn[]> = {
  [ReportSection.Summary]: REPORT_COLUMNS.filter((column) => column.startsWith('summary.')),
  [ReportSection.Tasks]: REPORT_COLUMNS.filter((column) => column.startsWith('tasks.')),
  [ReportSection.Work]: REPORT_COLUMNS.filter((column) => column.startsWith('work.')),
  [ReportSection.Time]: REPORT_COLUMNS.filter((column) => column.startsWith('time.')),
  [ReportSection.Habits]: REPORT_COLUMNS.filter((column) => column.startsWith('habits.')),
  [ReportSection.Goals]: REPORT_COLUMNS.filter((column) => column.startsWith('goals.')),
  [ReportSection.Budget]: REPORT_COLUMNS.filter((column) => column.startsWith('budget.')),
  [ReportSection.Taxes]: REPORT_COLUMNS.filter((column) => column.startsWith('taxes.')),
  [ReportSection.Notes]: REPORT_COLUMNS.filter((column) => column.startsWith('notes.')),
};

export const TASK_TABLE_COLUMNS: ReportColumn[] = [
  ReportColumn.TaskStatus,
  ReportColumn.TaskProject,
  ReportColumn.TaskDate,
  ReportColumn.TaskCompletedOn,
  ReportColumn.TaskSteps,
  ReportColumn.TaskTime,
  ReportColumn.TaskEstimate,
];

export const HABIT_TABLE_COLUMNS: ReportColumn[] = [
  ReportColumn.HabitRate,
  ReportColumn.HabitDone,
  ReportColumn.HabitMissed,
  ReportColumn.HabitSkipped,
  ReportColumn.HabitPending,
  ReportColumn.HabitStreak,
];

export const columnLabelKey = (column: ReportColumn): string => `reports.column.${column}`;

export const LEGACY_FIELD_COLUMN: Record<string, ReportColumn> = {
  status: ReportColumn.TaskStatus,
  project: ReportColumn.TaskProject,
  date: ReportColumn.TaskDate,
  steps: ReportColumn.TaskSteps,
  subtasks: ReportColumn.TaskSubtasks,
  time: ReportColumn.TaskTime,
  estimate: ReportColumn.TaskEstimate,
};

export const ReportLayout = {
  List: 'list',
  Table: 'table',
} as const;

export const REPORT_LAYOUTS: ReportLayout[] = [ReportLayout.List, ReportLayout.Table];

export const REPORT_LAYOUT_LABEL_KEY: Record<ReportLayout, string> = {
  [ReportLayout.List]: 'reports.layout.list',
  [ReportLayout.Table]: 'reports.layout.table',
};

export const DEFAULT_REPORT_OPTIONS: ReportOptions = {
  sections: Object.fromEntries(REPORT_SECTIONS.map((section) => [section, true])) as Record<ReportSection, boolean>,
  columns: {
    ...(Object.fromEntries(REPORT_COLUMNS.map((column) => [column, true])) as Record<ReportColumn, boolean>),
    [ReportColumn.TaskEstimate]: false,
    [ReportColumn.HabitPending]: false,
  },
  layout: ReportLayout.List,
};

export const REPORT_OPTIONS_STORAGE_NAME = 'magy-report-options';

export const REPORT_PAGE_SIZE = 5;

export const NOWRAP_CELL_MAX = 24;

export const HABIT_TYPE = 'HABIT';

export const NOTE_TITLE_MAX = 60;

export const WORK_TIME_PATTERN =
  /\s*\(\s*(\d+(?:[.,]\d+)?)\s*(hours?|hrs?|h|годин[аи]?|год|г|minutes?|mins?|m|хвилин[аи]?|хв)\.?\s*\)\s*$/iu;

export const WORK_MINUTE_UNIT = /^(m|х)/i;

export const MINUTES_PER_HOUR = 60;

export const REPORT_FILE_PREFIX = 'magy-report';

export const LAST_30_DAYS_OFFSET = 29;

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';

export const CARD_TITLE_CLASS = 'text-base font-heading flex items-center gap-2';

// #endregion

// #region Presets

export type ReportPreset = (typeof ReportPreset)[keyof typeof ReportPreset];

export const ReportPreset = {
  Work: 'work',
  Tasks: 'tasks',
  Project: 'project',
  Habits: 'habits',
  Finance: 'finance',
} as const;

export const REPORT_PRESETS: ReportPresetDef[] = [
  {
    key: ReportPreset.Work,
    emoji: '💼',
    labelKey: 'reports.preset.work',
    descKey: 'reports.preset.workDesc',
    scope: ReportScope.All,
    period: ReportPeriod.LastMonth,
    sections: [ReportSection.Summary, ReportSection.Work],
  },
  {
    key: ReportPreset.Tasks,
    emoji: '✅',
    labelKey: 'reports.preset.tasks',
    descKey: 'reports.preset.tasksDesc',
    scope: ReportScope.All,
    period: ReportPeriod.ThisMonth,
    sections: [ReportSection.Summary, ReportSection.Tasks, ReportSection.Time],
  },
  {
    key: ReportPreset.Project,
    emoji: '📁',
    labelKey: 'reports.preset.project',
    descKey: 'reports.preset.projectDesc',
    scope: ReportScope.Project,
    period: ReportPeriod.ThisMonth,
    sections: [ReportSection.Summary, ReportSection.Tasks, ReportSection.Work, ReportSection.Time],
    moduleKey: 'projects',
  },
  {
    key: ReportPreset.Habits,
    emoji: '🔁',
    labelKey: 'reports.preset.habits',
    descKey: 'reports.preset.habitsDesc',
    scope: ReportScope.All,
    period: ReportPeriod.ThisMonth,
    sections: [ReportSection.Summary, ReportSection.Habits, ReportSection.Goals],
  },
  {
    key: ReportPreset.Finance,
    emoji: '💰',
    labelKey: 'reports.preset.finance',
    descKey: 'reports.preset.financeDesc',
    scope: ReportScope.Budget,
    period: ReportPeriod.LastMonth,
    sections: [ReportSection.Summary, ReportSection.Budget, ReportSection.Taxes],
    moduleKey: 'budget',
  },
];

// #endregion

// #region Work report

export const WORK_REPORT_FILE_PREFIX = 'work-report';

// #endregion
