import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useI18nStore } from '../../../i18n/useI18nStore';
import { db, clearDatabase, APP_CONFIG_KEYS } from '../../../lib/db';
import type { Task } from '../../../modules/tasks/types';
import type { Project } from '../../../modules/projects/types';

export type AccentColor = 'lime' | 'violet' | 'teal';
export type ThemeMode = 'dark' | 'light';
/** UX level chosen at first run: beginner gets tips, pro gets a clean UI. */
export type UserLevel = 'beginner' | 'pro';

/** Monday-first weekday keys used for the per-day time budget. */
export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** Hours reserved per day: sleep/rest and fixed routines. */
export interface DayCapacity {
  sleepHours: number;
  routineHours: number;
}

/** Monday-first order; index matches `(date.getDay() + 6) % 7`. */
export const WEEKDAY_KEYS: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const DEFAULT_DAY: DayCapacity = { sleepHours: 8, routineHours: 8 };

const makeDefaultCapacity = (): Record<WeekdayKey, DayCapacity> =>
  Object.fromEntries(WEEKDAY_KEYS.map((key) => [key, { ...DEFAULT_DAY }])) as Record<WeekdayKey, DayCapacity>;

/** Anonymous default profile name, e.g. "User 4829". */
const makeDefaultUserName = (): string =>
  `User ${Math.floor(1000 + Math.random() * 9000)}`;

/** Resolves the capacity that applies to a concrete calendar date (per weekday). */
export const capacityForDate = (
  capacity: Record<WeekdayKey, DayCapacity>,
  date: Date
): DayCapacity => capacity[WEEKDAY_KEYS[(date.getDay() + 6) % 7]];

export interface SettingsState {
  userName: string;
  accentColor: AccentColor;
  themeMode: ThemeMode;
  /** After how many postpones to suggest decomposition. */
  postponeThreshold: number;
  autoArchiveCompleted: boolean;
  /** Keep completed tasks as history/archive (off = delete on completion). */
  keepHistory: boolean;
  /**
   * How many future habit occurrences to materialize per series. Tasks are
   * created N days ahead; when they run out (completed/skipped) the next
   * batch is generated. Default 7.
   */
  habitAheadCount: number;
  /**
   * Completed tasks older than this many days get compacted (subtasks,
   * timeLog and heavy fields stripped) to keep the DB small on the phone.
   * Default 30.
   */
  compactHistoryDays: number;
  /**
   * Daily time budget (Time Budgeting) per weekday: hours for sleep/rest and
   * fixed routines. The free focus budget = 24 - sleep - routine. Kept per
   * weekday because weekends have no routines and sleep varies by day.
   */
  dayCapacity: Record<WeekdayKey, DayCapacity>;
  /** Master switch — turns the whole Time Budgeting feature off. */
  timeBudgetEnabled: boolean;
  /** Beginner mode: show onboarding tips and guides (Pro mode hides them). */
  guidedMode: boolean;
  /** Beginner (tips/guides) vs Pro (clean UI) — synced with guidedMode. */
  userLevel: UserLevel;
  /** Whether the first-run beginner/pro choice was completed. */
  onboardingDone: boolean;
  setUserName: (name: string) => void;
  setAccentColor: (color: AccentColor) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setPostponeThreshold: (threshold: number) => void;
  toggleAutoArchive: () => void;
  setKeepHistory: (enabled: boolean) => void;
  setHabitAheadCount: (count: number) => void;
  setCompactHistoryDays: (days: number) => void;
  setDayCapacity: (day: WeekdayKey, capacity: DayCapacity) => void;
  setTimeBudgetEnabled: (enabled: boolean) => void;
  setGuidedMode: (enabled: boolean) => void;
  setUserLevel: (level: UserLevel) => void;
  completeOnboarding: () => void;
  exportData: () => Promise<void> | void;
  importData: (jsonString: string) => Promise<boolean> | boolean;
  clearAllData: () => Promise<void> | void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      userName: makeDefaultUserName(),
      accentColor: 'lime',
      themeMode: 'dark',
      postponeThreshold: 2,
      autoArchiveCompleted: false,
      keepHistory: true,
      habitAheadCount: 7,
      compactHistoryDays: 30,
      dayCapacity: makeDefaultCapacity(),
      timeBudgetEnabled: true,
      guidedMode: true,
      userLevel: 'beginner',
      onboardingDone: false,

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () => set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),
      setKeepHistory: (enabled) => set({ keepHistory: enabled }),
      setHabitAheadCount: (habitAheadCount) =>
        set({ habitAheadCount: Math.min(30, Math.max(1, habitAheadCount)) }),
      setCompactHistoryDays: (compactHistoryDays) =>
        set({ compactHistoryDays: Math.min(365, Math.max(0, compactHistoryDays)) }),
      setDayCapacity: (day, capacity) =>
        set((state) => ({ dayCapacity: { ...state.dayCapacity, [day]: capacity } })),
      setTimeBudgetEnabled: (timeBudgetEnabled) => set({ timeBudgetEnabled }),
      setGuidedMode: (enabled) => set({ guidedMode: enabled }),
      /** Choosing a level also sets guidedMode so tips match the choice. */
      setUserLevel: (level) => set({ userLevel: level, guidedMode: level === 'beginner' }),
      completeOnboarding: () => set({ onboardingDone: true }),

      /** Exports all app data (Dexie entities + localStorage config) as a JSON file. */
      exportData: async () => {
        const [tasks, projects] = await Promise.all([db.tasks.toArray(), db.projects.toArray()]);
        const config: Record<string, string> = {};
        for (const key of APP_CONFIG_KEYS) {
          const value = localStorage.getItem(key);
          if (value !== null) config[key] = value;
        }
        const data = {
          app: 'magy-backup',
          version: 2,
          exportedAt: new Date().toISOString(),
          tasks,
          projects,
          config,
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `magy-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      },

      /**
       * Imports a backup: restores Dexie entities + config, then reloads.
       * Supports both v2 (structured) and v1 (flat localStorage map) formats.
       */
      importData: async (jsonString: string) => {
        try {
          const parsed = JSON.parse(jsonString);
          if (parsed?.app === 'magy-backup' && parsed.version === 2) {
            await db.tasks.bulkPut((parsed.tasks ?? []) as Task[]);
            await db.projects.bulkPut((parsed.projects ?? []) as Project[]);
            for (const [key, value] of Object.entries(parsed.config ?? {})) {
              localStorage.setItem(key, value as string);
            }
          } else {
            /** Legacy v1: flat { storageKey: JSON-string } map. */
            for (const [key, value] of Object.entries(parsed)) {
              if (key === 'magy-tasks-storage' || key === 'magy-projects-storage') {
                const row = JSON.parse(value as string);
                const list = row?.state?.[key === 'magy-tasks-storage' ? 'tasks' : 'projects'] ?? [];
                if (key === 'magy-tasks-storage') await db.tasks.bulkPut(list as Task[]);
                else await db.projects.bulkPut(list as Project[]);
              } else {
                localStorage.setItem(key, value as string);
              }
            }
          }
          window.location.reload();
          return true;
        } catch {
          alert(useI18nStore.getState().t('settings.backup.importError'));
          return false;
        }
      },

      /** Wipes all app data (Dexie tables + localStorage config) after confirmation. */
      clearAllData: async () => {
        if (confirm(useI18nStore.getState().t('settings.backup.resetConfirm'))) {
          await clearDatabase();
          localStorage.clear();
          window.location.reload();
        }
      },
    }),
    {
      name: 'magy-settings-storage',
      version: 2,
      /**
       * Migrates the pre-2.0 flat dayCapacity `{sleepHours, routineHours}`
       * into the per-weekday record (applied to every day) and defaults
       * timeBudgetEnabled to true for older stores.
       */
      migrate: (persisted) => {
        const state = persisted as Partial<SettingsState> | undefined;
        /** Replace the old hardcoded default name with an anonymous one. */
        if (state && (!state.userName || state.userName === 'Олександр')) {
          state.userName = makeDefaultUserName();
        }
        if (state && !state.timeBudgetEnabled) state.timeBudgetEnabled = true;
        const legacy = state?.dayCapacity as
          | { sleepHours?: number; routineHours?: number }
          | undefined;
        if (legacy && !('mon' in legacy)) {
          state!.dayCapacity = Object.fromEntries(
            WEEKDAY_KEYS.map((key) => [
              key,
              { sleepHours: legacy.sleepHours ?? 8, routineHours: legacy.routineHours ?? 8 },
            ])
          ) as Record<WeekdayKey, DayCapacity>;
        }
        return state as Partial<SettingsState>;
      },
    }
  )
);
