import { t } from '@/utils/i18n';

// #region Constants

const MINUTES_PER_HOUR = 60;

// #endregion

// #region Public API

// "1 г 30 хв" / "45 хв" in the current UI language.
export const formatDuration = (minutes: number): string => {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / MINUTES_PER_HOUR);
  const rest = safe % MINUTES_PER_HOUR;
  if (hours === 0) return `${rest} ${t('budget.minSuffix')}`;
  if (rest === 0) return `${hours} ${t('budget.hourSuffix')}`;
  return `${hours} ${t('budget.hourSuffix')} ${rest} ${t('budget.minSuffix')}`;
};

// #endregion
