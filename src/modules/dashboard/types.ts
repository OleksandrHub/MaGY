import type { ModuleKey } from '@/types/modules';

// #region Types

export type WidgetKey = (typeof WidgetKey)[keyof typeof WidgetKey];


export type DashboardColumns = (typeof DashboardColumns)[keyof typeof DashboardColumns];

export type WidgetPlacement = Partial<Record<WidgetKey, number>>;

export interface WidgetDropTarget {
  column: number;
  beforeKey: WidgetKey | null;
}

export interface WidgetMeta {
  labelKey: string;
  // Feature module that must be enabled for the widget to show.
  moduleKey?: ModuleKey;
}

export interface DashboardState {
  widgets: WidgetKey[];
  placement: WidgetPlacement;
  pinnedTaskIds: string[];
  shownProjectIds: string[];
  editMode: boolean;
  setEditMode: (enabled: boolean) => void;
  toggleWidget: (key: WidgetKey) => void;
  placeWidget: (key: WidgetKey, column: number, beforeKey: WidgetKey | null) => void;
  pinTask: (taskId: string) => void;
  unpinTask: (taskId: string) => void;
  toggleShownProject: (projectId: string) => void;
  resetWidgets: () => void;
}

// #endregion

// #region Constants

export const WidgetKey = {
  Today: 'today',
  Projects: 'projects',
  Pomodoro: 'pomodoro',
  Calendar: 'calendar',
  Weekly: 'weekly',
  Inbox: 'inbox',
  Notes: 'notes',
  Tax: 'tax',
  Money: 'money',
  Goals: 'goals',
  Habits: 'habits',
  Team: 'team',
  Sleep: 'sleep',
  Schedule: 'schedule',
  Analytics: 'analytics',
  Reports: 'reports',
  Blog: 'blog',
  Support: 'support',
} as const;

export type DashboardDensity = (typeof DashboardDensity)[keyof typeof DashboardDensity];

export const DashboardDensity = {
  Comfortable: 'comfortable',
  Compact: 'compact',
} as const;

export type WeeklyMeasure = (typeof WeeklyMeasure)[keyof typeof WeeklyMeasure];

export const WeeklyMeasure = {
  Tasks: 'tasks',
  Hours: 'hours',
} as const;

export const MoneyCurrency = {
  UAH: 'UAH',
  USD: 'USD',
  EUR: 'EUR',
} as const;

export const DashboardColumns = {
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
} as const;

export const COLUMN_OPTIONS: DashboardColumns[] = [
  DashboardColumns.One,
  DashboardColumns.Two,
  DashboardColumns.Three,
  DashboardColumns.Four,
];

// Default widget lineup shown on the first run.
export const DEFAULT_WIDGETS: WidgetKey[] = [
  WidgetKey.Today,
  WidgetKey.Schedule,
  WidgetKey.Sleep,
  WidgetKey.Projects,
  WidgetKey.Pomodoro,
  WidgetKey.Weekly,
  WidgetKey.Inbox,
  WidgetKey.Money,
  WidgetKey.Tax,
  WidgetKey.Goals,
  WidgetKey.Habits,
  WidgetKey.Team,
];

export const DEFAULT_PLACEMENT: WidgetPlacement = Object.fromEntries(
  DEFAULT_WIDGETS.map((key, index) => [key, index % 3])
);

export const COLUMN_DROP_PREFIX = 'column:';

export const ViewportColumns = {
  OneBelow: 768,
  TwoBelow: 1280,
} as const;

export const DEFAULT_COLUMNS: DashboardColumns = DashboardColumns.Three;

// Widget metadata: i18n label key + optional module dependency.
export const WIDGET_META: Record<WidgetKey, WidgetMeta> = {
  [WidgetKey.Today]: { labelKey: 'dashboard.widget.today' },
  [WidgetKey.Projects]: { labelKey: 'dashboard.widget.projects', moduleKey: 'projects' },
  [WidgetKey.Pomodoro]: { labelKey: 'dashboard.widget.pomodoro', moduleKey: 'pomodoro' },
  [WidgetKey.Calendar]: { labelKey: 'dashboard.widget.calendar' },
  [WidgetKey.Weekly]: { labelKey: 'dashboard.widget.weekly' },
  [WidgetKey.Inbox]: { labelKey: 'dashboard.widget.inbox' },
  [WidgetKey.Notes]: { labelKey: 'dashboard.widget.notes', moduleKey: 'notes' },
  [WidgetKey.Tax]: { labelKey: 'dashboard.widget.tax', moduleKey: 'budget' },
  [WidgetKey.Money]: { labelKey: 'dashboard.widget.money', moduleKey: 'budget' },
  [WidgetKey.Goals]: { labelKey: 'dashboard.widget.goals', moduleKey: 'goals' },
  [WidgetKey.Habits]: { labelKey: 'dashboard.widget.habits' },
  [WidgetKey.Team]: { labelKey: 'dashboard.widget.team', moduleKey: 'community' },
  [WidgetKey.Sleep]: { labelKey: 'dashboard.widget.sleep', moduleKey: 'sleep' },
  [WidgetKey.Schedule]: { labelKey: 'dashboard.widget.schedule', moduleKey: 'schedule' },
  [WidgetKey.Analytics]: { labelKey: 'dashboard.widget.analytics', moduleKey: 'analytics' },
  [WidgetKey.Reports]: { labelKey: 'dashboard.widget.reports', moduleKey: 'reports' },
  [WidgetKey.Blog]: { labelKey: 'dashboard.widget.blog', moduleKey: 'blog' },
  [WidgetKey.Support]: { labelKey: 'dashboard.widget.support', moduleKey: 'support' },
};

// #endregion
