import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDuration } from '@/utils/duration';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import { timeBlockEnd } from '@/modules/tasks/utils';
import type { AutoPlanResult } from '../types';

interface AutoPlanDialogProps {
  result: AutoPlanResult;
  titleOf: (taskId: string) => string;
  onAccept: () => void;
  onClose: () => void;
}

export const AutoPlanDialog: React.FC<AutoPlanDialogProps> = ({ result, titleOf, onAccept, onClose }) => {
  const t = useT();
  const dates = [...new Set(result.proposals.map((proposal) => proposal.date))].sort();
  const isOverbooked = result.capacity.requestedMinutes > result.capacity.availableMinutes;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-lg max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('autoPlan.title')}</DialogTitle>
        </DialogHeader>
        <p className={`text-xs ${isOverbooked ? 'text-magy-warning-text' : 'text-magy-muted'}`}>
          {t('autoPlan.capacity', {
            requested: formatDuration(result.capacity.requestedMinutes),
            available: formatDuration(result.capacity.availableMinutes),
            awake: formatDuration(result.capacity.awakeMinutes),
            buffer: formatDuration(result.capacity.bufferMinutes),
          })}
          {isOverbooked && ` ${t('autoPlan.overbooked', { time: formatDuration(result.capacity.requestedMinutes - result.capacity.availableMinutes) })}`}
        </p>
        {result.proposals.length === 0 ? (
          <p className="text-sm text-magy-muted">{t('autoPlan.empty')}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {dates.map((date) => (
              <section key={date} className="flex flex-col gap-1">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-magy-muted">{formatShortDateString(date)}</h4>
                {result.proposals
                  .filter((proposal) => proposal.date === date)
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((proposal) => (
                    <div key={`${proposal.taskId}-${proposal.start}`} className="flex items-center gap-2 text-sm">
                      <span className="tabular-nums text-magy-muted">
                        {proposal.start}–{timeBlockEnd(proposal)}
                      </span>
                      <span className="flex-1 truncate">{titleOf(proposal.taskId)}</span>
                    </div>
                  ))}
              </section>
            ))}
          </div>
        )}
        {result.unplaced.length > 0 && (
          <div className="rounded-lg border border-magy-warning/40 bg-magy-warning/10 p-3 text-xs text-magy-warning-text">
            <p className="font-semibold mb-1">{t('autoPlan.unplacedTitle')}</p>
            {result.unplaced.map((item) => (
              <p key={item.taskId}>
                {titleOf(item.taskId)}: {formatDuration(item.minutes)}
              </p>
            ))}
            <p className="mt-1 text-magy-muted">{t('autoPlan.unplacedHint')}</p>
          </div>
        )}
        {result.unfilled.length > 0 && (
          <p className="text-xs text-magy-muted">
            {t('autoPlan.unfilled', {
              list: result.unfilled.map((item) => `${titleOf(item.taskId)} (${formatDuration(item.minutes)})`).join(', '),
            })}
          </p>
        )}
        <DialogFooter className="mt-2 gap-2">
          <Button variant="ghost" onClick={onClose} className="text-magy-muted">
            {t('slot.cancel')}
          </Button>
          <Button onClick={onAccept} disabled={result.proposals.length === 0}>
            {t('autoPlan.accept', { n: result.proposals.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
