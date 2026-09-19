import { useT } from '@/i18n/useI18nStore';
import { SPHERE_PERIODS, SPHERE_PERIOD_LABEL_KEY } from '../types';
import type { PeriodSwitchProps } from '../types';

// #region Internal helpers

const buttonClass = (active: boolean): string =>
  `text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
    active
      ? 'bg-magy-violet-primary/20 border-magy-violet-primary/50 text-magy-violet-text font-bold'
      : 'bg-transparent border-magy-border text-magy-muted hover:text-magy-text'
  }`;

// #endregion

// #region Component

export const PeriodSwitch: React.FC<PeriodSwitchProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1.5">
      {SPHERE_PERIODS.map((period) => (
        <button
          key={period}
          type="button"
          onClick={() => onChange(period)}
          className={buttonClass(period === value)}
        >
          {t(SPHERE_PERIOD_LABEL_KEY[period])}
        </button>
      ))}
    </div>
  );
};

// #endregion
