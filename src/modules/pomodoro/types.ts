// #region Types

export type PomodoroMode = (typeof PomodoroMode)[keyof typeof PomodoroMode];

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
}

// #endregion

// #region Constants

export const PomodoroMode = {
  Focus: 'focus',
  ShortBreak: 'shortBreak',
  LongBreak: 'longBreak',
} as const;

export const POMODORO_MODES: PomodoroMode[] = [
  PomodoroMode.Focus,
  PomodoroMode.ShortBreak,
  PomodoroMode.LongBreak,
];

export const MODE_LABEL_KEY: Record<PomodoroMode, string> = {
  [PomodoroMode.Focus]: 'pomodoro.mode.focus',
  [PomodoroMode.ShortBreak]: 'pomodoro.mode.short',
  [PomodoroMode.LongBreak]: 'pomodoro.mode.long',
};

export const MODE_RING_CLASS: Record<PomodoroMode, string> = {
  [PomodoroMode.Focus]: 'text-magy-lime-primary',
  [PomodoroMode.ShortBreak]: 'text-magy-teal-primary',
  [PomodoroMode.LongBreak]: 'text-magy-violet-primary',
};

export const MODE_BUTTON_CLASS: Record<PomodoroMode, string> = {
  [PomodoroMode.Focus]: 'bg-magy-lime-primary! text-magy-dark-bg!',
  [PomodoroMode.ShortBreak]: 'bg-magy-teal-primary! text-magy-dark-bg!',
  [PomodoroMode.LongBreak]: 'bg-magy-violet-primary! text-magy-dark-bg!',
};

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  autoStartBreaks: false,
  soundEnabled: true,
  notificationsEnabled: false,
};

export const MIN_MINUTES = 1;

export const MAX_MINUTES = 180;

export const SECONDS_PER_MINUTE = 60;

export const RING_RADIUS = 105;

export const RING_SIZE = 260;

export const RING_STROKE = 10;

export const NO_TASK_ID = '';

export const SELECT_CLASS =
  'w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text';

// #endregion

// #region Props

export interface TimerRingProps {
  mode: PomodoroMode;
  secondsLeft: number;
  durationSeconds: number;
  cycleCount: number;
  sessionsBeforeLongBreak: number;
}

export interface ModeTabsProps {
  mode: PomodoroMode;
  onChange: (mode: PomodoroMode) => void;
}

export interface TimerControlsProps {
  mode: PomodoroMode;
  running: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}

export interface SettingsCardProps {
  settings: PomodoroSettings;
  onChange: (patch: Partial<PomodoroSettings>) => void;
}

export interface SessionStatsProps {
  taskId: string;
  focusMinutes: number;
}

// #endregion
