import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { SLEEP_CUSTOMIZATION } from '../customization';
import { NO_SEGMENTS } from '../types';
import { useSleepStore } from '../store/useSleepStore';
import { isWithinHours, summarizeNight } from '../utils';
import { SleepNightSummary } from './SleepNightSummary';
import { SleepSegmentForm } from './SleepSegmentForm';
import { SleepSegmentList } from './SleepSegmentList';

export const SleepMorningPrompt: React.FC = () => {
  const t = useT();
  const today = todayDateString();
  const norm = useSleepStore((state) => state.norm);
  const segments = useSleepStore((state) => state.log[today] ?? NO_SEGMENTS);
  const dismissedOn = useSleepStore((state) => state.promptDismissedOn);
  const addSegment = useSleepStore((state) => state.addSegment);
  const updateSegment = useSleepStore((state) => state.updateSegment);
  const removeSegment = useSleepStore((state) => state.removeSegment);
  const fillWithNorm = useSleepStore((state) => state.fillWithNorm);
  const dismissPrompt = useSleepStore((state) => state.dismissPrompt);
  const { values } = useCustomization(SLEEP_CUSTOMIZATION);
  const [isOpen, setIsOpen] = useState(
    () =>
      values.morningPrompt &&
      segments.length === 0 &&
      dismissedOn !== today &&
      isWithinHours(new Date().getHours(), values.morningStartHour, values.morningEndHour)
  );

  const close = () => {
    dismissPrompt(today);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <Dialog open onOpenChange={(next) => !next && close()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('sleep.prompt.title')}</DialogTitle>
        </DialogHeader>
        <SleepSegmentList
          segments={segments}
          onUpdate={(segmentId, draft) => updateSegment(today, segmentId, draft)}
          onRemove={(segmentId) => removeSegment(today, segmentId)}
        />
        <SleepSegmentForm
          norm={norm}
          canFillNorm={segments.length === 0}
          onAdd={(draft) => addSegment(today, draft)}
          onFillNorm={() => fillWithNorm(today)}
        />
        {segments.length > 0 && (
          <SleepNightSummary summary={summarizeNight(segments, norm)} showAwakenings={values.sleepShowAwakenings} />
        )}
        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={close} className="text-magy-muted hover:text-magy-text">
            {segments.length > 0 ? t('sleep.prompt.done') : t('sleep.prompt.skip')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
