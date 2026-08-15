import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AccentColor = 'lime' | 'violet' | 'teal';
export type ThemeMode = 'dark' | 'light';

export interface SettingsState {
  userName: string;
  accentColor: AccentColor;
  themeMode: ThemeMode;
  postponeThreshold: number; // Через скільки відкладень підказувати декомпозицію
  autoArchiveCompleted: boolean;
  setUserName: (name: string) => void;
  setAccentColor: (color: AccentColor) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setPostponeThreshold: (threshold: number) => void;
  toggleAutoArchive: () => void;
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

      setUserName: (name) => set({ userName: name }),
      setAccentColor: (color) => set({ accentColor: color }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setPostponeThreshold: (threshold) => set({ postponeThreshold: threshold }),
      toggleAutoArchive: () => set((state) => ({ autoArchiveCompleted: !state.autoArchiveCompleted })),

      // Експорт усіх збережених даних проєкту у JSON файл
      exportData: () => {
        // localStorage не можна розгортати через {...localStorage} — це віддає лише
        // індекси/ключі. Збираємо пари «ключ -> значення» коректно.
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

      // Імпорт резервної копії
      importData: (jsonString: string) => {
        try {
          const parsed = JSON.parse(jsonString);
          Object.keys(parsed).forEach((key) => {
            localStorage.setItem(key, parsed[key]);
          });
          window.location.reload();
          return true;
        } catch {
          alert('Помилка при зчитуванні файлу резервної копії!');
          return false;
        }
      },

      // Повне очищення даних
      clearAllData: () => {
        if (confirm('Ви впевнені, що хочете видалити ВСІ дані MaGY? Цю дію неможливо скасувати.')) {
          localStorage.clear();
          window.location.reload();
        }
      },
    }),
    { name: 'magy-settings-storage' }
  )
);
