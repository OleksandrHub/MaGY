import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/TimeInput';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { formatDuration } from '@/utils/duration';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import type { SlotBreak } from '../types';

const DEFAULT_BREAK_MINUTES = 30;
const FIELD_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text text-sm';

interface SlotBreaksFieldProps {
  start?: string;
  minutes: number;
  breaks: SlotBreak[];
  onChange: (breaks: SlotBreak[]) => void;
}

const middleOf = (start: string | undefined, minutes: number) =>
  clockFromMinutes((minutesFromClock(start ?? '') ?? 0) + Math.floor(minutes / 2));

export const SlotBreaksField: React.FC<SlotBreaksFieldProps> = ({ start, minutes, breaks, onChange }) => {
  const t = useT();
  const breakTotal = breaks.reduce((sum, pause) => sum + pause.minutes, 0);

  const change = (index: number, changes: Partial<SlotBreak>) =>
    onChange(breaks.map((pause, i) => (i === index ? { ...pause, ...changes } : pause)));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-magy-muted">
        <span>{t('slot.breaks')}</span>
        {minutes > 0 && (
          <span className="tabular-nums">
            {t('slot.workTime', { time: formatDuration(Math.max(0, minutes - breakTotal)) })}
          </span>
        )}
      </div>
      {breaks.map((pause, index) => (
        <div key={index} className="flex items-center gap-2">
          <TimeInput
            value={pause.start}
            onChange={(value) => change(index, { start: value ?? '' })}
            aria-label={t('slot.breakStart')}
            className={`w-20 text-center ${FIELD_CLASS}`}
          />
          <DraftNumberInput
            value={pause.minutes}
            onChange={(value) => change(index, { minutes: value })}
            min={5}
            step={5}
            aria-label={t('slot.breakMinutes')}
            className={`w-20 ${FIELD_CLASS}`}
          />
          <span className="text-xs text-magy-muted">{t('slot.minutesShort')}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange(breaks.filter((_, i) => i !== index))}
            aria-label={t('slot.removeBreak')}
            className="ml-auto text-magy-error-text hover:text-magy-error-text"
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onChange([...breaks, { start: middleOf(start, minutes), minutes: DEFAULT_BREAK_MINUTES }])}
        className="self-start p-0 h-auto text-xs text-magy-teal-text hover:text-magy-teal-text"
      >
        <PlusIcon className="size-3.5" />
        {t('slot.addBreak')}
      </Button>
    </div>
  );
};
