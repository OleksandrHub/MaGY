import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uk, type Dictionary, type Language } from './uk';

export type { Language } from './uk';

// #region Internal helpers

const loaded: Partial<Record<Language, Dictionary>> = { uk };

const loadDictionary = async (language: Language): Promise<void> => {
  if (loaded[language]) return;
  if (language === 'en') {
    loaded.en = (await import('./en')).en;
  }
};

// #endregion

// #region Types

interface I18nState {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  revision: number;
}

// #endregion

// #region Store

export const useI18nStore = create<I18nState>()(
  persist(
    (set, get) => ({
      language: 'uk',
      revision: 0,

      setLanguage: (language) => {
        set({ language });
        void loadDictionary(language).then(() =>
          set((state) => ({ revision: state.revision + 1 }))
        );
      },

      t: (key, params) => {
        const dict = loaded[get().language] ?? uk;
        let str = dict[key] ?? uk[key] ?? key;
        if (params) {
          Object.entries(params).forEach(([paramKey, value]) => {
            str = str.replaceAll(`{${paramKey}}`, String(value));
          });
        }
        return str;
      },
    }),
    {
      name: 'magy-i18n-storage',
      partialize: (state) => ({ language: state.language }),
      onRehydrateStorage: () => (state) => {
        if (state && state.language !== 'uk') {
          void loadDictionary(state.language).then(() =>
            useI18nStore.setState((s) => ({ revision: s.revision + 1 }))
          );
        }
      },
    }
  )
);

// #endregion

// #region Public API

export const useT = (): I18nState['t'] => {
  useI18nStore((state) => state.language);
  useI18nStore((state) => state.revision);
  return useI18nStore.getState().t;
};

// #endregion
