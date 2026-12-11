import { useT } from '@/i18n/useI18nStore';
import { TimeInput } from '@/components/TimeInput';
import type { SleepNorm } from '../types';

interface SleepNormEditorProps {
  norm: SleepNorm;
  onChange: (norm: SleepNorm) => void;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const SleepNormEditor: React.FC<SleepNormEditorProps> = ({ norm, onChange }) => {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-magy-muted">
      <span>{t('sleep.normLabel')}</span>
      <TimeInput
        value={norm.start}
        onChange={(start) => start && onChange({ ...norm, start })}
        aria-label={t('sleep.normStart')}
        className={INPUT_CLASS}
      />
      <span>–</span>
      <TimeInput
        value={norm.end}
        onChange={(end) => end && onChange({ ...norm, end })}
        aria-label={t('sleep.normEnd')}
        className={INPUT_CLASS}
      />
    </div>
  );
};
