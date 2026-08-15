import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useI18nStore } from '../../../i18n/useI18nStore';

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
  setGuidedMode: (enabled: boolean) => void;
  setUserLevel: (level: UserLevel) => void;
  completeOnboarding: () => void;
  exportData: () => void;
  importData: (jsonString: string) => boolean;
  clearAllData: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      userName: 'Олександр',
      accentColor: 'lime',
      themeMode: 'dark',
      postponeThreshold: 2,
      autoArchiveCompleted: false,
      guidedMode: true,
      userLevel: 'beginner',
      onboardingDone: false,

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () => set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),
      setGuidedMode: (enabled) => set({ guidedMode: enabled }),
      // Choosing a level also sets guidedMode so tips match the choice.
      setUserLevel: (level) => set({ userLevel: level, guidedMode: level === 'beginner' }),
      completeOnboarding: () => set({ onboardingDone: true }),

      // Exports all persisted app data as a JSON file.
      // Note: {...localStorage} yields only indices, not key/value pairs.
      exportData: () => {
        const data: Record<string, string> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key) data[key] = localStorage.getItem(key) ?? '';
        }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `magy-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      },

      // Imports a backup file: writes every key back to localStorage, then reloads.
      importData: (jsonString: string) => {
        try {
          const parsed = JSON.parse(jsonString);
          Object.keys(parsed).forEach((key) => {
            localStorage.setItem(key, parsed[key]);
          });
          window.location.reload();
          return true;
        } catch {
          alert(useI18nStore.getState().t('settings.backup.importError'));
          return false;
        }
      },

      // Wipes all data after confirmation.
      clearAllData: () => {
        if (confirm(useI18nStore.getState().t('settings.backup.resetConfirm'))) {
          localStorage.clear();
          window.location.reload();
        }
      },
    }),
    { name: 'magy-settings-storage' }
  )
);
