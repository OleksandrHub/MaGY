import { useI18nStore } from '@/i18n/useI18nStore';

// #region Public API

export const t = (key: string, params?: Record<string, string | number>): string =>
  useI18nStore.getState().t(key, params);

// #endregion
