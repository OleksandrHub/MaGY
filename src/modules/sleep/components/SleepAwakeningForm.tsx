import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/TimeInput';
import type { SleepAwakening } from '../types';

interface SleepAwakeningFormProps {
  onAdd: (awakening: SleepAwakening) => boolean;
  onCancel: () => void;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const SleepAwakeningForm: React.FC<SleepAwakeningFormProps> = ({ onAdd, onCancel }) => {
  const t = useT();
  const [from, setFrom] = useState<string | undefined>();
  const [to, setTo] = useState<string | undefined>();
  const [hasError, setHasError] = useState(false);

  const handleAdd = () => {
    if (from === undefined || to === undefined) return;
    setHasError(!onAdd({ from, to }));
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-magy-muted">{t('sleep.awakening.from')}</span>
        <TimeInput value={from} onChange={setFrom} placeholder="02:00" aria-label={t('sleep.awakening.from')} className={INPUT_CLASS} />
        <span className="text-magy-muted">{t('sleep.awakening.to')}</span>
        <TimeInput value={to} onChange={setTo} placeholder="05:00" aria-label={t('sleep.awakening.to')} className={INPUT_CLASS} />
        <Button size="sm" onClick={handleAdd} disabled={from === undefined || to === undefined}>
          {t('sleep.add')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel} className="text-magy-muted">
          {t('sleep.cancel')}
        </Button>
      </div>
      {hasError && <p className="text-xs text-magy-error-text">{t('sleep.awakening.invalid')}</p>}
    </div>
  );
};
