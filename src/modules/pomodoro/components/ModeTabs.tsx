import { useT } from '@/i18n/useI18nStore';
import { MODE_BUTTON_CLASS, MODE_LABEL_KEY, POMODORO_MODES } from '../types';
import type { ModeTabsProps } from '../types';

// #region Component

export const ModeTabs: React.FC<ModeTabsProps> = ({ mode, onChange }) => {
  const t = useT();

  return (
    <div
      role="tablist"
      className="flex rounded-lg overflow-hidden border border-magy-border self-start"
    >
      {POMODORO_MODES.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={mode === option}
          onClick={() => onChange(option)}
          className={`px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
            mode === option
              ? MODE_BUTTON_CLASS[option]
              : 'bg-magy-surface text-magy-muted hover:text-magy-text'
          }`}
        >
          {t(MODE_LABEL_KEY[option])}
        </button>
      ))}
    </div>
  );
};

// #endregion
