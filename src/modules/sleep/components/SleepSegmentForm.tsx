import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/TimeInput';
import type { SleepNorm, SleepSegmentDraft } from '../types';

interface SleepSegmentFormProps {
  norm: SleepNorm;
  canFillNorm: boolean;
  onAdd: (draft: SleepSegmentDraft) => boolean;
  onFillNorm: () => void;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const SleepSegmentForm: React.FC<SleepSegmentFormProps> = ({
  norm,
  canFillNorm,
  onAdd,
  onFillNorm,
}) => {
  const t = useT();
  const [start, setStart] = useState<string | undefined>();
  const [end, setEnd] = useState<string | undefined>();
  const [hasError, setHasError] = useState(false);

  const isComplete = start !== undefined && end !== undefined;

  const changeStart = (value: string | undefined) => {
    setStart(value);
    setHasError(false);
  };

  const changeEnd = (value: string | undefined) => {
    setEnd(value);
    setHasError(false);
  };

  const handleAdd = () => {
    if (start === undefined || end === undefined) return;
    const isAdded = onAdd({ start, end });
    setHasError(!isAdded);
    if (!isAdded) return;
    setStart(undefined);
    setEnd(undefined);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-magy-muted">
          {t('sleep.from')}
          <TimeInput
            value={start}
            onChange={changeStart}
            placeholder={norm.start}
            aria-label={t('sleep.from')}
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-magy-muted">
          {t('sleep.to')}
          <TimeInput
            value={end}
            onChange={changeEnd}
            placeholder={norm.end}
            aria-label={t('sleep.to')}
            className={INPUT_CLASS}
          />
        </label>
        <Button size="sm" onClick={handleAdd} disabled={!isComplete}>
          {t('sleep.add')}
        </Button>
      </div>
      {hasError && <p className="text-xs text-magy-error-text">{t('sleep.invalidSegment')}</p>}
      {canFillNorm && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onFillNorm}
          className="self-start text-magy-lime-text hover:text-magy-lime-text"
        >
          {t('sleep.asNorm', { start: norm.start, end: norm.end })}
        </Button>
      )}
    </div>
  );
};
