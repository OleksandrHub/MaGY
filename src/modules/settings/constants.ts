import type {
  AccentOption,
  ThemeOption,
  UserLevelOption,
  LanguageOption,
  ModuleOption,
  CountLabel,
} from './types';

export const ACCENTS: AccentOption[] = [
  { value: 'lime', labelKey: 'settings.appearance.accent.lime', hex: '#C7EA46' },
  { value: 'violet', labelKey: 'settings.appearance.accent.violet', hex: '#BF7CE8' },
  { value: 'teal', labelKey: 'settings.appearance.accent.teal', hex: '#1ABC9C' },
];

export const THEMES: ThemeOption[] = [
  { value: 'dark', labelKey: 'settings.appearance.theme.dark' },
  { value: 'light', labelKey: 'settings.appearance.theme.light' },
];

export const USER_LEVELS: UserLevelOption[] = [
  { value: 'beginner', labelKey: 'settings.tasks.level.beginner', descKey: 'settings.tasks.level.beginnerDesc' },
  { value: 'pro', labelKey: 'settings.tasks.level.pro', descKey: 'settings.tasks.level.proDesc' },
];

export const LANGUAGES: LanguageOption[] = [
  { value: 'uk', labelKey: 'settings.language.uk' },
  { value: 'en', labelKey: 'settings.language.en' },
];

export const MODULES: ModuleOption[] = [
  { key: 'dashboard', labelKey: 'settings.modules.dashboard' },
  { key: 'projects', labelKey: 'settings.modules.projects' },
  { key: 'tasks', labelKey: 'settings.modules.tasks' },
  { key: 'calendar', labelKey: 'settings.modules.calendar' },
  { key: 'pomodoro', labelKey: 'settings.modules.pomodoro' },
  { key: 'notes', labelKey: 'settings.modules.notes' },
  { key: 'goals', labelKey: 'settings.modules.goals' },
  { key: 'budget', labelKey: 'settings.modules.budget' },
  { key: 'analytics', labelKey: 'settings.modules.analytics' },
  { key: 'blog', labelKey: 'settings.modules.blog' },
  { key: 'community', labelKey: 'settings.modules.community' },
  { key: 'support', labelKey: 'settings.modules.support' },
];

/** Labels the sync card uses for each entity count (translated). */
export const COUNT_LABELS: CountLabel[] = [
  { key: 'tasks', labelKey: 'sync.count.tasks' },
  { key: 'projects', labelKey: 'sync.count.projects' },
  { key: 'notes', labelKey: 'sync.count.notes' },
  { key: 'goals', labelKey: 'sync.count.goals' },
  { key: 'wallets', labelKey: 'sync.count.wallets' },
  { key: 'transactions', labelKey: 'sync.count.transactions' },
  { key: 'taxEntries', labelKey: 'sync.count.taxEntries' },
];

/** Shared card/input styling for settings cards. */
export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';
export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';
