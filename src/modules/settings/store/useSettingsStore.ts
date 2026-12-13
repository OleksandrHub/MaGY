import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { db, clearTables, APP_CONFIG_KEYS, BACKUP_EXTRA_TABLES } from '@/lib/db';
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
  LOCAL_RESET_SCOPES,
  RESET_SCOPE_OPTIONS,
  RESET_SCOPE_TABLES,
  RESETTABLE_STORAGE_KEYS,
  ResetScope,
  SETTINGS_DEFAULTS,
  SETTINGS_LIMITS,
  SETTINGS_STORAGE_NAME,
  SETTINGS_STORAGE_VERSION,
  ThemeMode,
  UserLevel,
} from '../types';
import type {
  BackupPayload,
  SettingsState,
} from '../types';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useSyncStore } from '@/store/useSyncStore';
import { toast } from 'sonner';

// #region Internal helpers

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
      compactHistoryDays: SETTINGS_DEFAULTS.compactHistoryDays,
      guidedMode: true,
      userLevel: UserLevel.Beginner,
      onboardingDone: false,
      sleepMinutes: SETTINGS_DEFAULTS.sleepMinutes,

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () =>
        set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),
      setKeepHistory: (enabled) => set({ keepHistory: enabled }),
      setCompactHistoryDays: (compactHistoryDays) =>
        set({
          compactHistoryDays: clamp(
            compactHistoryDays,
            SETTINGS_LIMITS.compactHistoryMin,
            SETTINGS_LIMITS.compactHistoryMax
          ),
        }),
      setGuidedMode: (enabled) => set({ guidedMode: enabled }),
      setUserLevel: (level) =>
        set({ userLevel: level, guidedMode: level === UserLevel.Beginner }),
      completeOnboarding: () => set({ onboardingDone: true }),
      setSleepMinutes: (minutes) =>
        set({ sleepMinutes: clamp(Math.round(minutes), 0, SETTINGS_LIMITS.sleepMinutesMax) }),

      exportData: async () => {
        const [tasks, projects, ...extra] = await Promise.all([
          db.tasks.toArray(),
          db.projects.toArray(),
          ...BACKUP_EXTRA_TABLES.map((name) => db.table(name).toArray()),
        ]);
        const data: BackupPayload = {
          app: BACKUP_APP_ID,
          version: BACKUP_VERSION,
          exportedAt: new Date().toISOString(),
          tasks,
          projects,
          config: readConfig(),
          tables: Object.fromEntries(BACKUP_EXTRA_TABLES.map((name, index) => [name, extra[index]])),
        };
        downloadJson(datedFilename(BACKUP_APP_ID, 'json'), data);
      },

      importData: async (jsonString: string) => {
        try {
          const parsed = JSON.parse(jsonString);
          if (parsed?.app === BACKUP_APP_ID && parsed.version === BACKUP_VERSION) {
            await db.tasks.bulkPut((parsed.tasks ?? []) as Task[]);
            await db.projects.bulkPut((parsed.projects ?? []) as Project[]);
            for (const name of BACKUP_EXTRA_TABLES) {
              const rows = (parsed as BackupPayload).tables?.[name];
              if (rows?.length) await db.table(name).bulkPut(rows);
            }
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

      // Clears only the ticked groups. The device stays signed in and paired:
      // no scope touches the account or sync keys, see docs/dev/selective-reset.md.
      resetSelected: async (selection) => {
        const chosen = RESET_SCOPE_OPTIONS.filter((option) => selection[option.value]);
        if (chosen.length === 0) {
          toast.error(t('settings.reset.pickOne'));
          return;
        }
        const scopeNames = chosen.map((option) => t(option.labelKey));
        if (!confirm(t('settings.reset.confirm', { scopes: scopeNames.join(', ') }))) return;

        const tables = LOCAL_RESET_SCOPES.filter((scope) => selection[scope]).flatMap(
          (scope) => RESET_SCOPE_TABLES[scope] ?? []
        );
        if (tables.length > 0) await clearTables(tables);
        if (selection[ResetScope.Settings]) {
          RESETTABLE_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
        }
        if (selection[ResetScope.Cloud]) {
          await useTeamStore.getState().deleteOwnedTeamData();
          await useSyncStore.getState().clearOwnSnapshots();
        }
        toast.success(t('settings.reset.done'));
        if (tables.length > 0 || selection[ResetScope.Settings]) {
          // The in-memory stores still hold the cleared rows — reload rebuilds
          // them from the database, which is now the trimmed truth.
          window.location.reload();
        } else {
          // Cloud-only reset: drop the stale team cache without reloading.
          useTeamStore.getState().reset();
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
        return state as Partial<SettingsState>;
      },
    }
  )
);

// #endregion
