import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTaskStore } from '@/store/useTaskStore';
import { formatDuration } from '@/utils/duration';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { IMPORTANCE_LABEL_KEY } from '@/modules/tasks/importance';
import type { Importance } from '@/modules/tasks/importance';
import { useSlotStore } from '../store/useSlotStore';
import { usePlanningContext } from '../hooks/usePlanningContext';
import { proposeFor, wizardFillers, wizardQueue } from '../wizard';
import { WizardProposal } from './WizardProposal';

interface WeekWizardProps {
  weekDates: string[];
  onClose: () => void;
}

const WizardStage = {
  Intro: 'intro',
  Tasks: 'tasks',
  Fillers: 'fillers',
  Done: 'done',
} as const;

type WizardStage = (typeof WizardStage)[keyof typeof WizardStage];

export const WeekWizard: React.FC<WeekWizardProps> = ({ weekDates, onClose }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const extendHabits = useTaskStore((state) => state.extendHabits);
  const slots = useSlotStore((state) => state.slots);
  const addSlot = useSlotStore((state) => state.addSlot);
  const context = usePlanningContext();
  const [stage, setStage] = useState<WizardStage>(WizardStage.Intro);
  const [shouldExtendHabits, setShouldExtendHabits] = useState(true);
  const [queue, setQueue] = useState(() => wizardQueue(tasks, slots.filter((slot) => weekDates.includes(slot.date))));
  const [index, setIndex] = useState(0);
  const [acceptedCount, setAcceptedCount] = useState(0);

  const titleOf = (taskId: string) => tasks.find((task) => task.id === taskId)?.title ?? t('slot.missingTask');
  const current = queue[index];
  const proposal = current ? proposeFor([current], tasks, slots, weekDates, context) : null;
  const fillerProposal = stage === WizardStage.Fillers ? proposeFor(wizardFillers(tasks, slots), tasks, slots, weekDates, context) : null;

  const start = () => {
    if (shouldExtendHabits) extendHabits(weekDates[weekDates.length - 1]);
    const freshQueue = wizardQueue(useTaskStore.getState().tasks, slots.filter((slot) => weekDates.includes(slot.date)));
    setQueue(freshQueue);
    setStage(freshQueue.length > 0 ? WizardStage.Tasks : WizardStage.Fillers);
  };

  const next = () => {
    if (index + 1 < queue.length) setIndex(index + 1);
    else setStage(WizardStage.Fillers);
  };

  const accept = () => {
    proposal?.proposals.forEach(addSlot);
    if (proposal?.proposals.length) setAcceptedCount(acceptedCount + 1);
    next();
  };

  const acceptFillers = () => {
    fillerProposal?.proposals.forEach(addSlot);
    setStage(WizardStage.Done);
  };

  const weekLabel = `${formatShortDateString(weekDates[0])} – ${formatShortDateString(weekDates[weekDates.length - 1])}`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('wizard.title', { week: weekLabel })}</DialogTitle>
        </DialogHeader>

        {stage === WizardStage.Intro && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-magy-muted">{t('wizard.intro', { n: queue.length })}</p>
            <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
              {t('wizard.extendHabits')}
              <Switch checked={shouldExtendHabits} onCheckedChange={setShouldExtendHabits} />
            </label>
          </div>
        )}

        {stage === WizardStage.Tasks && current && proposal && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-magy-muted">{t('wizard.progress', { current: index + 1, total: queue.length })}</p>
            <div>
              <p className="text-base font-semibold">{titleOf(current.taskId)}</p>
              <p className="text-xs text-magy-muted">
                {t(IMPORTANCE_LABEL_KEY[current.importance as Importance])} · {formatDuration(current.remainingMinutes)}
              </p>
            </div>
            <p className="text-sm">{t('wizard.question')}</p>
            {proposal.proposals.length > 0 ? (
              <WizardProposal drafts={proposal.proposals} />
            ) : (
              <p className="text-xs text-magy-warning-text">{t('wizard.noRoom')}</p>
            )}
            {proposal.unplaced.length > 0 && proposal.proposals.length > 0 && (
              <p className="text-xs text-magy-warning-text">
                {t('wizard.partial', { time: formatDuration(proposal.unplaced[0].minutes) })}
              </p>
            )}
          </div>
        )}

        {stage === WizardStage.Fillers && fillerProposal && (
          <div className="flex flex-col gap-3">
            <p className="text-sm">{t('wizard.fillers')}</p>
            {fillerProposal.proposals.length > 0 ? (
              <WizardProposal drafts={fillerProposal.proposals} titleOf={titleOf} />
            ) : (
              <p className="text-xs text-magy-muted">{t('wizard.noFillers')}</p>
            )}
          </div>
        )}

        {stage === WizardStage.Done && <p className="text-sm text-magy-muted">{t('wizard.done', { n: acceptedCount })}</p>}

        <DialogFooter className="mt-2 flex-wrap gap-2">
          {stage === WizardStage.Intro && <Button onClick={start}>{t('wizard.start')}</Button>}
          {stage === WizardStage.Tasks && (
            <>
              <Button variant="ghost" onClick={next} className="text-magy-muted">
                {t('wizard.no')}
              </Button>
              <Button onClick={accept} disabled={!proposal?.proposals.length}>
                {t('wizard.yes')}
              </Button>
            </>
          )}
          {stage === WizardStage.Fillers && (
            <>
              <Button variant="ghost" onClick={() => setStage(WizardStage.Done)} className="text-magy-muted">
                {t('wizard.no')}
              </Button>
              <Button onClick={acceptFillers} disabled={!fillerProposal?.proposals.length}>
                {t('wizard.yes')}
              </Button>
            </>
          )}
          {stage === WizardStage.Done && <Button onClick={onClose}>{t('wizard.close')}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
