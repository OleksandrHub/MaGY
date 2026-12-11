import { useState } from 'react';
import { PlusIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/TimeInput';
import type { SleepAwakening, SleepNightActions, SleepNorm, SleepSegmentDraft } from '../types';
import { awakeningsOf, sortByNight } from '../utils';
import { SleepAwakeningForm } from './SleepAwakeningForm';
import { SleepTimeline } from './SleepTimeline';

interface SleepNightEditorProps {
  segments: SleepSegmentDraft[];
  norm: SleepNorm;
  actions: SleepNightActions;
}

const INPUT_CLASS = 'w-20 h-8 text-center';

export const SleepNightEditor: React.FC<SleepNightEditorProps> = ({ segments, norm, actions }) => {
  const t = useT();
  const [isAddingAwakening, setIsAddingAwakening] = useState(false);
  const [hasEdgeError, setHasEdgeError] = useState(false);

  const ordered = sortByNight(segments);
  const bedtime = ordered[0]?.start;
  const wakeTime = ordered.at(-1)?.end;
  const awakenings = awakeningsOf(segments);

  const changeEdge = (apply: (clock: string) => boolean) => (clock: string | undefined) => {
    if (clock) setHasEdgeError(!apply(clock));
  };

  const addAwakening = (awakening: SleepAwakening) => {
    const isAdded = actions.onAddAwakening(awakening);
    if (isAdded) setIsAddingAwakening(false);
    return isAdded;
  };

  if (ordered.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <SleepTimeline segments={segments} norm={norm} />
        <Button onClick={actions.onFillNorm} className="bg-magy-lime-primary! text-magy-dark-bg! font-bold">
          {t('sleep.asNorm', { start: norm.start, end: norm.end })}
        </Button>
        <p className="text-xs text-magy-muted text-center">{t('sleep.asNormHint')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SleepTimeline segments={segments} norm={norm} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-magy-muted">{t('sleep.bedtime')}</span>
        <TimeInput value={bedtime} onChange={changeEdge(actions.onSetBedtime)} aria-label={t('sleep.bedtime')} className={INPUT_CLASS} />
        <span className="text-magy-muted">{t('sleep.wakeTime')}</span>
        <TimeInput value={wakeTime} onChange={changeEdge(actions.onSetWakeTime)} aria-label={t('sleep.wakeTime')} className={INPUT_CLASS} />
      </div>
      {hasEdgeError && <p className="text-xs text-magy-error-text">{t('sleep.edgeInvalid')}</p>}
      {awakenings.length > 0 && (
        <ul className="flex flex-col gap-1">
          {awakenings.map((awakening, index) => (
            <li key={`${awakening.from}-${awakening.to}`} className="flex items-center gap-2 text-sm">
              <span className="flex-1 text-magy-text">
                {t('sleep.awakening.item', { from: awakening.from, to: awakening.to })}
              </span>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => actions.onRemoveAwakening(index)}
                aria-label={t('sleep.awakening.remove')}
                className="text-magy-muted hover:text-magy-error-text"
              >
                <XIcon className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {isAddingAwakening ? (
        <SleepAwakeningForm onAdd={addAwakening} onCancel={() => setIsAddingAwakening(false)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsAddingAwakening(true)}
            className="text-magy-lime-text hover:text-magy-lime-text"
          >
            <PlusIcon className="size-4" />
            {t('sleep.awakening.add')}
          </Button>
          <Button variant="ghost" size="sm" onClick={actions.onClear} className="text-magy-muted hover:text-magy-error-text">
            {t('sleep.clear')}
          </Button>
        </div>
      )}
    </div>
  );
};
