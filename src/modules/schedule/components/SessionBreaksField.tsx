import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import type { SessionBreak } from '../types';

const DEFAULT_BREAK_MINUTES = 60;
const NUMBER_CLASS = 'h-7 w-16 bg-magy-surface-2 border-magy-border text-magy-text text-xs text-center';

interface SessionBreaksFieldProps {
  sessionMinutes: number;
  breaks: SessionBreak[];
  onChange: (breaks: SessionBreak[]) => void;
}

export const SessionBreaksField: React.FC<SessionBreaksFieldProps> = ({ sessionMinutes, breaks, onChange }) => {
  const t = useT();
  const breakTotal = breaks.reduce((sum, pause) => sum + pause.minutes, 0);

  const change = (index: number, changes: Partial<SessionBreak>) =>
    onChange(breaks.map((pause, i) => (i === index ? { ...pause, ...changes } : pause)));

  return (
    <div className="flex flex-col gap-2 text-xs text-magy-muted">
      <div className="flex items-center justify-between">
        <span className="text-sm text-magy-text">{t('schedule.targets.breaks')}</span>
        <span className="tabular-nums">
          {t('schedule.targets.session', { time: formatDuration(sessionMinutes), work: formatDuration(Math.max(0, sessionMinutes - breakTotal)) })}
        </span>
      </div>
      {breaks.map((pause, index) => (
        <div key={index} className="flex items-center gap-1.5">
          <span>{t('schedule.targets.breakAfter')}</span>
          <DraftNumberInput value={pause.offset} onChange={(offset) => change(index, { offset: Math.round(offset) })} min={0} max={sessionMinutes} step={15} aria-label={t('schedule.targets.breakAfter')} className={NUMBER_CLASS} />
          <span>{t('schedule.targets.breakFor')}</span>
          <DraftNumberInput value={pause.minutes} onChange={(minutes) => change(index, { minutes: Math.round(minutes) })} min={5} max={sessionMinutes} step={15} aria-label={t('schedule.targets.breakFor')} className={NUMBER_CLASS} />
          <span>{t('slot.minutesShort')}</span>
          <Button type="button" variant="ghost" size="icon-xs" onClick={() => onChange(breaks.filter((_, i) => i !== index))} aria-label={t('slot.removeBreak')} className="ml-auto text-magy-muted hover:text-magy-error-text">
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onChange([...breaks, { offset: Math.round(sessionMinutes / 2), minutes: DEFAULT_BREAK_MINUTES }])}
        className="h-auto self-start p-0 text-xs text-magy-teal-text hover:text-magy-teal-text"
      >
        <PlusIcon className="size-3.5" />
        {t('slot.addBreak')}
      </Button>
    </div>
  );
};
