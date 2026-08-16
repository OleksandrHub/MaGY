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

export interface SettingsState {
  userName: string;
  accentColor: AccentColor;
  themeMode: ThemeMode;
  /** After how many postpones to suggest decomposition. */
  postponeThreshold: number;
  autoArchiveCompleted: boolean;
  /** Keep completed tasks as history/archive (off = delete on completion). */
  keepHistory: boolean;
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
      userName: 'Олександр',
      accentColor: 'lime',
      themeMode: 'dark',
      postponeThreshold: 2,
      autoArchiveCompleted: false,
      keepHistory: true,
      guidedMode: true,
      userLevel: 'beginner',
      onboardingDone: false,

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () => set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),
      setKeepHistory: (enabled) => set({ keepHistory: enabled }),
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
    { name: 'magy-settings-storage' }
  )
);
