import type { BackupExtraTable } from '@/lib/db';
import type React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Language } from '@/i18n/types';
import type { ModuleKey } from '@/types/modules';
import type { SyncCounts } from '@/store/useSyncStore';
import type { LocalTableName } from '@/lib/db';
import { UI_STATE_STORAGE_KEY } from '@/utils/uiState';
import { CUSTOMIZATION_STORAGE_KEY } from '@/store/types/customization';

// #region Types

export type AccentColor = (typeof AccentColor)[keyof typeof AccentColor];

export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode];

export type UserLevel = (typeof UserLevel)[keyof typeof UserLevel];

export type WeekdayKey = (typeof WeekdayKey)[keyof typeof WeekdayKey];

export type ResetScope = (typeof ResetScope)[keyof typeof ResetScope];

// Which data groups the selective reset wipes.
export type ResetSelection = Record<ResetScope, boolean>;

export interface LocalSummary {
  counts: SyncCounts;
  total: number;
}

export interface ThemeOption {
  value: ThemeMode;
  labelKey: string;
}

export interface UserLevelOption {
  value: UserLevel;
  labelKey: string;
  descKey: string;
}

export interface LanguageOption {
  value: Language;
  labelKey: string;
}

export type ModuleGroup = (typeof ModuleGroup)[keyof typeof ModuleGroup];

export const ModuleGroup = {
  Work: 'work',
  Personal: 'personal',
  Community: 'community',
} as const;

export const MODULE_GROUPS: { value: ModuleGroup; labelKey: string }[] = [
  { value: ModuleGroup.Work, labelKey: 'settings.modules.group.work' },
  { value: ModuleGroup.Personal, labelKey: 'settings.modules.group.personal' },
  { value: ModuleGroup.Community, labelKey: 'settings.modules.group.community' },
];

export interface ModuleOption {
  key: ModuleKey;
  labelKey: string;
  descriptionKey: string;
  group: ModuleGroup;
}

export interface ResetScopeOption {
  value: ResetScope;
  labelKey: string;
  hintKey: string;
}

export interface CountLabel {
  key: keyof SyncCounts;
  labelKey: string;
}

export interface SettingsState {
  userName: string;
  accentColor: AccentColor;
  themeMode: ThemeMode;
  postponeThreshold: number;
  autoArchiveCompleted: boolean;
  keepHistory: boolean;
  compactHistoryDays: number;
  guidedMode: boolean;
  userLevel: UserLevel;
  onboardingDone: boolean;
  sleepMinutes: number;
  setUserName: (name: string) => void;
  setAccentColor: (color: AccentColor) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setPostponeThreshold: (threshold: number) => void;
  toggleAutoArchive: () => void;
  setKeepHistory: (enabled: boolean) => void;
  setCompactHistoryDays: (days: number) => void;
  setGuidedMode: (enabled: boolean) => void;
  setUserLevel: (level: UserLevel) => void;
  completeOnboarding: () => void;
  setSleepMinutes: (minutes: number) => void;
  exportData: () => Promise<void> | void;
  importData: (jsonString: string) => Promise<boolean> | boolean;
  resetSelected: (selection: ResetSelection) => Promise<void>;
}

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  tasks: unknown[];
  projects: unknown[];
  config: Record<string, string>;
  tables?: Partial<Record<BackupExtraTable, unknown[]>>;
}

// #endregion

// #region Constants

export const AccentColor = {
  Lime: 'lime',
  Violet: 'violet',
  Teal: 'teal',
} as const;

export const ThemeMode = {
  Dark: 'dark',
  Light: 'light',
  System: 'system',
} as const;

export const UserLevel = {
  Beginner: 'beginner',
  Pro: 'pro',
} as const;

export const WeekdayKey = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
} as const;

export const WEEKDAY_KEYS: WeekdayKey[] = [
  WeekdayKey.Mon,
  WeekdayKey.Tue,
  WeekdayKey.Wed,
  WeekdayKey.Thu,
  WeekdayKey.Fri,
  WeekdayKey.Sat,
  WeekdayKey.Sun,
];

export const BACKUP_APP_ID = 'magy-backup';
export const BACKUP_VERSION = 2;

export const LEGACY_STORAGE_KEYS = {
  Tasks: 'magy-tasks-storage',
  Projects: 'magy-projects-storage',
} as const;

export const SETTINGS_STORAGE_NAME = 'magy-settings-storage';
export const SETTINGS_STORAGE_VERSION = 2;

export const ResetScope = {
  Tasks: 'tasks',
  Projects: 'projects',
  Notes: 'notes',
  Goals: 'goals',
  Budget: 'budget',
  Settings: 'settings',
  Cloud: 'cloud',
} as const;

// The scopes that wipe local entity tables, in the order the dialog lists them.
export const LOCAL_RESET_SCOPES: ResetScope[] = [
  ResetScope.Tasks,
  ResetScope.Projects,
  ResetScope.Notes,
  ResetScope.Goals,
  ResetScope.Budget,
];

// Every scope in dialog order, with the strings that name and explain it.
export const RESET_SCOPE_OPTIONS: ResetScopeOption[] = [
  { value: ResetScope.Tasks, labelKey: 'settings.reset.scopeTasks', hintKey: 'settings.reset.scopeTasksHint' },
  { value: ResetScope.Projects, labelKey: 'settings.reset.scopeProjects', hintKey: 'settings.reset.scopeProjectsHint' },
  { value: ResetScope.Notes, labelKey: 'settings.reset.scopeNotes', hintKey: 'settings.reset.scopeNotesHint' },
  { value: ResetScope.Goals, labelKey: 'settings.reset.scopeGoals', hintKey: 'settings.reset.scopeGoalsHint' },
  { value: ResetScope.Budget, labelKey: 'settings.reset.scopeBudget', hintKey: 'settings.reset.scopeBudgetHint' },
  { value: ResetScope.Settings, labelKey: 'settings.reset.scopeSettings', hintKey: 'settings.reset.scopeSettingsHint' },
  { value: ResetScope.Cloud, labelKey: 'settings.reset.scopeCloud', hintKey: 'settings.reset.scopeCloudHint' },
];

// Dexie tables each local scope clears (budget covers the whole money module).
export const RESET_SCOPE_TABLES: Partial<Record<ResetScope, LocalTableName[]>> = {
  [ResetScope.Tasks]: ['tasks'],
  [ResetScope.Projects]: ['projects'],
  [ResetScope.Notes]: ['notes'],
  [ResetScope.Goals]: ['goals'],
  [ResetScope.Budget]: ['wallets', 'transactions', 'taxEntries', 'budgetPlans', 'budgetCategories'],
};

// App-config localStorage keys the «settings» scope clears. Account and sync
// keys are deliberately absent — resetting data must not sign the device out
// or break cross-device sync, see docs/dev/selective-reset.md.
export const RESETTABLE_STORAGE_KEYS: string[] = [
  SETTINGS_STORAGE_NAME,
  'magy-modules-storage',
  'magy-i18n-storage',
  'magy-dashboard-storage',
  'magy-pomodoro-storage',
  'magy-tax-storage',
  CUSTOMIZATION_STORAGE_KEY,
  UI_STATE_STORAGE_KEY,
  LEGACY_STORAGE_KEYS.Tasks,
  LEGACY_STORAGE_KEYS.Projects,
];

export const LEGACY_DEFAULT_USER_NAME = 'User';

export const SETTINGS_DEFAULTS = {
  postponeThreshold: 2,
  compactHistoryDays: 30,
  sleepMinutes: 0,
} as const;

export const SETTINGS_LIMITS = {
  compactHistoryMin: 0,
  compactHistoryMax: 365,
  postponeMin: 1,
  postponeMax: 10,
  dayHoursMin: 0,
  dayHoursMax: 16,
  sleepMinutesMax: 24 * 60,
} as const;

export const TASK_CSV_COLUMNS = [
  'id',
  'title',
  'type',
  'priority',
  'dueDate',
  'status',
  'subtasks',
];

export const TASK_CSV_STATUS = {
  Completed: 'completed',
  Active: 'active',
} as const;

// #endregion

// #region UI options

export const THEMES: ThemeOption[] = [
  { value: ThemeMode.Dark, labelKey: 'settings.appearance.theme.dark' },
  { value: ThemeMode.Light, labelKey: 'settings.appearance.theme.light' },
  { value: ThemeMode.System, labelKey: 'settings.appearance.theme.system' },
];

export const USER_LEVELS: UserLevelOption[] = [
  {
    value: UserLevel.Beginner,
    labelKey: 'settings.tasks.level.beginner',
    descKey: 'settings.tasks.level.beginnerDesc',
  },
  {
    value: UserLevel.Pro,
    labelKey: 'settings.tasks.level.pro',
    descKey: 'settings.tasks.level.proDesc',
  },
];

export const LANGUAGES: LanguageOption[] = [
  { value: Language.Uk, labelKey: 'settings.language.uk' },
  { value: Language.En, labelKey: 'settings.language.en' },
];

export const MODULES: ModuleOption[] = [
  { key: 'dashboard', labelKey: 'settings.modules.dashboard', descriptionKey: 'settings.modules.desc.dashboard', group: ModuleGroup.Work },
  { key: 'tasks', labelKey: 'settings.modules.tasks', descriptionKey: 'settings.modules.desc.tasks', group: ModuleGroup.Work },
  { key: 'projects', labelKey: 'settings.modules.projects', descriptionKey: 'settings.modules.desc.projects', group: ModuleGroup.Work },
  { key: 'calendar', labelKey: 'settings.modules.calendar', descriptionKey: 'settings.modules.desc.calendar', group: ModuleGroup.Work },
  { key: 'pomodoro', labelKey: 'settings.modules.pomodoro', descriptionKey: 'settings.modules.desc.pomodoro', group: ModuleGroup.Work },
  { key: 'notes', labelKey: 'settings.modules.notes', descriptionKey: 'settings.modules.desc.notes', group: ModuleGroup.Work },
  { key: 'sleep', labelKey: 'settings.modules.sleep', descriptionKey: 'settings.modules.desc.sleep', group: ModuleGroup.Personal },
  { key: 'schedule', labelKey: 'settings.modules.schedule', descriptionKey: 'settings.modules.desc.schedule', group: ModuleGroup.Personal },
  { key: 'goals', labelKey: 'settings.modules.goals', descriptionKey: 'settings.modules.desc.goals', group: ModuleGroup.Personal },
  { key: 'budget', labelKey: 'settings.modules.budget', descriptionKey: 'settings.modules.desc.budget', group: ModuleGroup.Personal },
  { key: 'analytics', labelKey: 'settings.modules.analytics', descriptionKey: 'settings.modules.desc.analytics', group: ModuleGroup.Personal },
  { key: 'reports', labelKey: 'settings.modules.reports', descriptionKey: 'settings.modules.desc.reports', group: ModuleGroup.Personal },
  { key: 'blog', labelKey: 'settings.modules.blog', descriptionKey: 'settings.modules.desc.blog', group: ModuleGroup.Community },
  { key: 'community', labelKey: 'settings.modules.community', descriptionKey: 'settings.modules.desc.community', group: ModuleGroup.Community },
  { key: 'support', labelKey: 'settings.modules.support', descriptionKey: 'settings.modules.desc.support', group: ModuleGroup.Community },
];

export const COUNT_LABELS: CountLabel[] = [
  { key: 'tasks', labelKey: 'sync.count.tasks' },
  { key: 'projects', labelKey: 'sync.count.projects' },
  { key: 'notes', labelKey: 'sync.count.notes' },
  { key: 'goals', labelKey: 'sync.count.goals' },
  { key: 'wallets', labelKey: 'sync.count.wallets' },
  { key: 'transactions', labelKey: 'sync.count.transactions' },
  { key: 'taxEntries', labelKey: 'sync.count.taxEntries' },
  { key: 'budgetPlans', labelKey: 'sync.count.budgetPlans' },
  { key: 'budgetCategories', labelKey: 'sync.count.budgetCategories' },
];

export const ALWAYS_ON_MODULE: ModuleKey = 'tasks';

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';
export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';

// #endregion

// #region Props

export interface NewDeviceSyncDialogProps {
  open: boolean;
  onClose: () => void;
}

// #endregion

export type SettingsSection = (typeof SettingsSection)[keyof typeof SettingsSection];

export const SettingsSection = {
  General: 'general',
  Appearance: 'appearance',
  Navigation: 'navigation',
  Modules: 'modules',
  Tasks: 'tasks',
  Data: 'data',
  Account: 'account',
} as const;

export interface SettingsSectionOption {
  value: SettingsSection;
  labelKey: string;
  icon: LucideIcon;
}

export interface SettingsCardEntry {
  id: string;
  section: SettingsSection;
  searchKeys: readonly string[];
  Component: React.FC;
}

