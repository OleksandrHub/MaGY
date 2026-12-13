import type { ModuleKey } from '@/types/modules';
import type { MoveDirection } from '@/types/ordering';

// #region Types

export type WidgetKey = (typeof WidgetKey)[keyof typeof WidgetKey];


export type DashboardColumns = (typeof DashboardColumns)[keyof typeof DashboardColumns];

// Full-width flags per widget (true = the widget spans its own row).
export type WidgetWidths = Record<WidgetKey, boolean>;

export interface WidgetMeta {
  labelKey: string;
  // Feature module that must be enabled for the widget to show.
  moduleKey?: ModuleKey;
}

export interface DashboardState {
  // Enabled widgets in display order.
  widgets: WidgetKey[];
  // Full-width flags per widget.
  widths: WidgetWidths;
  // Max grid columns (1–4); the viewport can only narrow it further.
  columns: DashboardColumns;
  // Tasks pinned to «Today» (manual focus / My Day).
  pinnedTaskIds: string[];
  // Edit mode: rearrange, resize, add/remove widgets.
  editMode: boolean;
  setEditMode: (enabled: boolean) => void;
  toggleWidget: (key: WidgetKey) => void;
  toggleWidth: (key: WidgetKey) => void;
  // Moves a widget one step in the given direction (reorder).
  moveWidget: (key: WidgetKey, direction: MoveDirection) => void;
  // Reorders a widget to a concrete index (drag-and-drop).
  moveWidgetToIndex: (key: WidgetKey, targetIndex: number) => void;
  setColumns: (columns: DashboardColumns) => void;
  pinTask: (taskId: string) => void;
  unpinTask: (taskId: string) => void;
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

export const DEFAULT_WIDTHS: WidgetWidths = {
  [WidgetKey.Today]: false,
  [WidgetKey.Projects]: false,
  [WidgetKey.Pomodoro]: false,
  [WidgetKey.Calendar]: false,
  [WidgetKey.Weekly]: false,
  [WidgetKey.Inbox]: false,
  [WidgetKey.Notes]: false,
  [WidgetKey.Tax]: false,
  [WidgetKey.Money]: false,
  [WidgetKey.Goals]: false,
  [WidgetKey.Habits]: false,
  [WidgetKey.Team]: false,
  [WidgetKey.Sleep]: false,
  [WidgetKey.Schedule]: false,
  [WidgetKey.Analytics]: false,
  [WidgetKey.Reports]: false,
  [WidgetKey.Blog]: false,
  [WidgetKey.Support]: false,
};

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
