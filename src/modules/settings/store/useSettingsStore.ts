import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { db, clearDatabase, APP_CONFIG_KEYS } from '@/lib/db';
import { downloadJson, datedFilename } from '@/utils/download';
import { t } from '@/utils/i18n';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import {
  AccentColor,
  BACKUP_APP_ID,
  BACKUP_VERSION,
  LEGACY_DEFAULT_USER_NAME,
  LEGACY_STORAGE_KEYS,
  SETTINGS_DEFAULTS,
  SETTINGS_LIMITS,
  SETTINGS_STORAGE_NAME,
  SETTINGS_STORAGE_VERSION,
  ThemeMode,
  UserLevel,
  WeekdayKey,
  WEEKDAY_KEYS,
} from '../types';
import type { BackupPayload, DayCapacity, DayCapacityMap, SettingsState } from '../types';

// #region Internal helpers

const DEFAULT_DAY: DayCapacity = {
  sleepHours: SETTINGS_DEFAULTS.sleepHours,
  routineHours: SETTINGS_DEFAULTS.routineHours,
};

const makeDefaultCapacity = (): DayCapacityMap =>
  Object.fromEntries(WEEKDAY_KEYS.map((key) => [key, { ...DEFAULT_DAY }])) as DayCapacityMap;

const makeDefaultUserName = (): string => `User ${Math.floor(1000 + Math.random() * 9000)}`;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const readConfig = (): Record<string, string> => {
  const config: Record<string, string> = {};
  for (const key of APP_CONFIG_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) config[key] = value;
  }
  return config;
};

const restoreLegacyBackup = async (parsed: Record<string, unknown>): Promise<void> => {
  for (const [key, value] of Object.entries(parsed)) {
    if (key === LEGACY_STORAGE_KEYS.Tasks || key === LEGACY_STORAGE_KEYS.Projects) {
      const isTasks = key === LEGACY_STORAGE_KEYS.Tasks;
      const row = JSON.parse(value as string);
      const list = row?.state?.[isTasks ? 'tasks' : 'projects'] ?? [];
      if (isTasks) await db.tasks.bulkPut(list as Task[]);
      else await db.projects.bulkPut(list as Project[]);
    } else {
      localStorage.setItem(key, value as string);
    }
  }
};

// #endregion

// #region Public API

export const capacityForDate = (capacity: DayCapacityMap, date: Date): DayCapacity =>
  capacity[WEEKDAY_KEYS[(date.getDay() + 6) % 7]];

// #endregion

// #region Store

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      userName: makeDefaultUserName(),
      accentColor: AccentColor.Lime,
      themeMode: ThemeMode.Dark,
      postponeThreshold: SETTINGS_DEFAULTS.postponeThreshold,
      autoArchiveCompleted: false,
      keepHistory: true,
      habitAheadCount: SETTINGS_DEFAULTS.habitAheadCount,
      compactHistoryDays: SETTINGS_DEFAULTS.compactHistoryDays,
      dayCapacity: makeDefaultCapacity(),
      timeBudgetEnabled: true,
      guidedMode: true,
      userLevel: UserLevel.Beginner,
      onboardingDone: false,

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () =>
        set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),
      setKeepHistory: (enabled) => set({ keepHistory: enabled }),
      setHabitAheadCount: (habitAheadCount) =>
        set({
          habitAheadCount: clamp(
            habitAheadCount,
            SETTINGS_LIMITS.habitAheadMin,
            SETTINGS_LIMITS.habitAheadMax
          ),
        }),
      setCompactHistoryDays: (compactHistoryDays) =>
        set({
          compactHistoryDays: clamp(
            compactHistoryDays,
            SETTINGS_LIMITS.compactHistoryMin,
            SETTINGS_LIMITS.compactHistoryMax
          ),
        }),
      setDayCapacity: (day, capacity) =>
        set((state) => ({ dayCapacity: { ...state.dayCapacity, [day]: capacity } })),
      setTimeBudgetEnabled: (timeBudgetEnabled) => set({ timeBudgetEnabled }),
      setGuidedMode: (enabled) => set({ guidedMode: enabled }),
      setUserLevel: (level) =>
        set({ userLevel: level, guidedMode: level === UserLevel.Beginner }),
      completeOnboarding: () => set({ onboardingDone: true }),

      exportData: async () => {
        const [tasks, projects] = await Promise.all([db.tasks.toArray(), db.projects.toArray()]);
        const data: BackupPayload = {
          app: BACKUP_APP_ID,
          version: BACKUP_VERSION,
          exportedAt: new Date().toISOString(),
          tasks,
          projects,
          config: readConfig(),
        };
        downloadJson(datedFilename(BACKUP_APP_ID, 'json'), data);
      },

      importData: async (jsonString: string) => {
        try {
          const parsed = JSON.parse(jsonString);
          if (parsed?.app === BACKUP_APP_ID && parsed.version === BACKUP_VERSION) {
            await db.tasks.bulkPut((parsed.tasks ?? []) as Task[]);
            await db.projects.bulkPut((parsed.projects ?? []) as Project[]);
            for (const [key, value] of Object.entries(parsed.config ?? {})) {
              localStorage.setItem(key, value as string);
            }
          } else {
            await restoreLegacyBackup(parsed);
          }
          window.location.reload();
          return true;
        } catch {
          alert(t('settings.backup.importError'));
          return false;
        }
      },

      clearAllData: async () => {
        if (confirm(t('settings.backup.resetConfirm'))) {
          await clearDatabase();
          localStorage.clear();
          window.location.reload();
        }
      },
    }),
    {
      name: SETTINGS_STORAGE_NAME,
      version: SETTINGS_STORAGE_VERSION,
      migrate: (persisted) => {
        const state = persisted as Partial<SettingsState> | undefined;
        if (state && (!state.userName || state.userName === LEGACY_DEFAULT_USER_NAME)) {
          state.userName = makeDefaultUserName();
        }
        if (state && !state.timeBudgetEnabled) state.timeBudgetEnabled = true;
        const legacy = state?.dayCapacity as
          | { sleepHours?: number; routineHours?: number }
          | undefined;
        if (legacy && !(WeekdayKey.Mon in legacy)) {
          state!.dayCapacity = Object.fromEntries(
            WEEKDAY_KEYS.map((key) => [
              key,
              {
                sleepHours: legacy.sleepHours ?? SETTINGS_DEFAULTS.sleepHours,
                routineHours: legacy.routineHours ?? SETTINGS_DEFAULTS.routineHours,
              },
            ])
          ) as DayCapacityMap;
        }
        return state as Partial<SettingsState>;
      },
    }
  )
);

// #endregion
