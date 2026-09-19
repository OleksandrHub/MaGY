import { useT } from '@/i18n/useI18nStore';
import { GOAL_SORTS, GOAL_SORT_LABEL_KEY } from '../types';
import type { GoalSortSwitchProps } from '../types';

// #region Internal helpers

const buttonClass = (active: boolean): string =>
  `text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
    active
      ? 'bg-magy-violet-primary/20 border-magy-violet-primary/50 text-magy-violet-text font-bold'
      : 'bg-transparent border-magy-border text-magy-muted hover:text-magy-text'
  }`;

// #endregion

// #region Component

export const GoalSortSwitch: React.FC<GoalSortSwitchProps> = ({ value, onChange }) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1.5">
      {GOAL_SORTS.map((sort) => (
        <button
          key={sort}
          type="button"
          onClick={() => onChange(sort)}
          className={buttonClass(sort === value)}
        >
          {t(GOAL_SORT_LABEL_KEY[sort])}
        </button>
      ))}
    </div>
  );
};

// #endregion
