import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import type { TransferPlan } from '../transfer';

interface TransferWeekDialogProps {
  plan: TransferPlan;
  titleOf: (taskId: string) => string;
  onConfirm: () => void;
  onClose: () => void;
}

export const TransferWeekDialog: React.FC<TransferWeekDialogProps> = ({ plan, titleOf, onConfirm, onClose }) => {
  const t = useT();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('schedule.transfer.title')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-1 text-sm text-magy-muted">
          <p>{t('schedule.transfer.updated', { n: plan.updatedCount })}</p>
          {plan.createdCount > 0 && <p>{t('schedule.transfer.created', { n: plan.createdCount })}</p>}
          {plan.convertedTitles.length > 0 && (
            <p className="text-magy-text">{t('schedule.transfer.converted', { list: plan.convertedTitles.join(', ') })}</p>
          )}
          <p className="text-xs">{t('schedule.transfer.slotsStay')}</p>
        </div>
        {plan.skipped.length > 0 && (
          <div className="rounded-lg border border-magy-warning/40 bg-magy-warning/10 p-3 text-xs text-magy-warning-text">
            <p className="mb-1 font-semibold">{t('schedule.transfer.skippedTitle')}</p>
            {plan.skipped.map((slot) => (
              <p key={slot.id}>
                {formatShortDateString(slot.date)} {slot.start} · {titleOf(slot.taskId)}
              </p>
            ))}
            <p className="mt-1 text-magy-muted">{t('schedule.transfer.skippedHint')}</p>
          </div>
        )}
        <DialogFooter className="mt-2 gap-2">
          <Button variant="ghost" onClick={onClose} className="text-magy-muted">
            {t('slot.cancel')}
          </Button>
          <Button onClick={onConfirm} disabled={plan.changed.length === 0}>
            {t('schedule.transfer.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
