import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { translations, type Language } from './translations';

interface I18nState {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set, get) => ({
      language: 'uk',
      setLanguage: (language) => set({ language }),

      /**
       * Returns the translation for a key, interpolating {param} placeholders.
       * @param key dictionary key (e.g. 'nav.tasks')
       * @param params values for placeholders like {name}, {count}
       * @returns translated string; falls back to Ukrainian, then to the key itself
       */
      t: (key, params) => {
        const dict = translations[get().language] ?? translations.uk;
        let str = dict[key] ?? translations.uk[key] ?? key;
        if (params) {
          Object.entries(params).forEach(([paramKey, value]) => {
            str = str.replaceAll(`{${paramKey}}`, String(value));
          });
        }
        return str;
      },
    }),
    { name: 'magy-i18n-storage' }
  )
);

/**
 * Translation hook for components.
 * Subscribes to the language so the component re-renders on change,
 * while returning a stable reference to t().
 */
export const useT = (): I18nState['t'] => {
  useI18nStore((state) => state.language);
  return useI18nStore.getState().t;
};
