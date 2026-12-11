export const SLEEP_STORAGE_KEY = 'magy-sleep-storage';

export const MINUTES_PER_HOUR = 60;

export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const NIGHT_ORIGIN_MINUTES = 12 * MINUTES_PER_HOUR;

export const GOOD_SLEEP_TOLERANCE_MINUTES = 30;

export const POOR_SLEEP_THRESHOLD_MINUTES = 120;

export const MIN_HISTORY_DAYS = 3;

export const MAX_HISTORY_DAYS = 14;

export const DEFAULT_HISTORY_DAYS = 7;

export const DEFAULT_MORNING_START_HOUR = 4;

export const DEFAULT_MORNING_END_HOUR = 12;

export const HOURS_PER_DAY = 24;

export const BAR_SCALE_OF_NORM = 1.25;

export const PLUS_SIGN = '+';

export const MINUS_SIGN = '−';

export type SleepTone = (typeof SleepTone)[keyof typeof SleepTone];

export const SleepTone = {
  Good: 'good',
  Slight: 'slight',
  Poor: 'poor',
} as const;

export const SLEEP_TONE_CLASS: Record<SleepTone, string> = {
  [SleepTone.Good]: 'text-magy-success',
  [SleepTone.Slight]: 'text-magy-warning-text',
  [SleepTone.Poor]: 'text-magy-error-text',
};

export const SLEEP_TONE_BAR_CLASS: Record<SleepTone, string> = {
  [SleepTone.Good]: 'bg-magy-success',
  [SleepTone.Slight]: 'bg-magy-warning',
  [SleepTone.Poor]: 'bg-magy-error',
};

export const NO_SEGMENTS: SleepSegment[] = [];

export interface SleepNorm {
  start: string;
  end: string;
}

export const DEFAULT_SLEEP_NORM: SleepNorm = { start: '22:00', end: '07:00' };

export interface SleepSegment {
  id: string;
  start: string;
  end: string;
}

export type SleepSegmentDraft = Pick<SleepSegment, 'start' | 'end'>;

export type SleepLog = Record<string, SleepSegment[]>;

export interface SleepNightSummary {
  actualMinutes: number;
  normMinutes: number;
  deviationMinutes: number;
  awakenings: number;
  awakeMinutes: number;
  tone: SleepTone;
}

export interface SleepWeekSummary {
  loggedDays: number;
  averageActualMinutes: number;
  averageDeviationMinutes: number;
  tone: SleepTone;
}

export interface SleepWeekRow {
  date: string;
  summary: SleepNightSummary | null;
}

export interface SleepState {
  norm: SleepNorm;
  log: SleepLog;
  promptDismissedOn?: string;
  setNorm: (norm: SleepNorm) => void;
  addSegment: (date: string, draft: SleepSegmentDraft) => boolean;
  updateSegment: (date: string, segmentId: string, draft: SleepSegmentDraft) => boolean;
  removeSegment: (date: string, segmentId: string) => void;
  fillWithNorm: (date: string) => void;
  dismissPrompt: (date: string) => void;
}
