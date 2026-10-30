import { useT } from '@/i18n/useI18nStore';
import { useModuleStore } from '@/store/useModulesStore';
import { cn } from '@/lib/utils';
import { REPORT_PRESETS } from '../types';
import type { ReportPresetsProps } from '../types';

// #region Component

export const ReportPresets: React.FC<ReportPresetsProps> = ({ active, onApply }) => {
  const t = useT();
  const modules = useModuleStore((state) => state.modules);
  const presets = REPORT_PRESETS.filter((preset) => !preset.moduleKey || modules[preset.moduleKey]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
      {presets.map((preset) => (
        <button
          key={preset.key}
          type="button"
          onClick={() => onApply(preset)}
          aria-pressed={active === preset.key}
          className={cn(
            'flex flex-col items-start gap-0.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer min-w-0',
            active === preset.key
              ? 'border-magy-lime-primary bg-magy-lime-primary/10'
              : 'border-magy-border bg-magy-surface hover:border-magy-lime-primary/50'
          )}
        >
          <span className="text-sm font-bold text-magy-text truncate max-w-full">
            {preset.emoji} {t(preset.labelKey)}
          </span>
          <span className="text-[11px] text-magy-muted leading-snug">{t(preset.descKey)}</span>
        </button>
      ))}
    </div>
  );
};

// #endregion
