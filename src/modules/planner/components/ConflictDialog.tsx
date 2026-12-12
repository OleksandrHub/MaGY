import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatShortDateString } from '@/modules/tasks/dateUtils';
import type { SlotConflict } from '../types';

interface ConflictDialogProps {
  conflict: SlotConflict;
  titleOf: (taskId: string) => string;
  onApply: () => void;
  onKeep: () => void;
  onUndo: () => void;
}

export const ConflictDialog: React.FC<ConflictDialogProps> = ({ conflict, titleOf, onApply, onKeep, onUndo }) => {
  const t = useT();
  const canApply = conflict.moves.some((move) => move.to);

  return (
    <Dialog open onOpenChange={(open) => !open && onKeep()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{t('conflict.title')}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted">
          {t('conflict.text', { title: titleOf(conflict.moved.taskId), time: conflict.moved.start })}
        </p>
        <ul className="flex flex-col gap-1 text-sm">
          {conflict.moves.map((move) => (
            <li key={move.slot.id} className="flex flex-wrap items-center gap-x-2">
              <span className="font-semibold">{titleOf(move.slot.taskId)}</span>
              <span className="text-magy-muted">
                {formatShortDateString(move.slot.date)} {move.slot.start}
              </span>
              <span className="text-magy-muted">→</span>
              {move.to ? (
                <span className="text-magy-lime-text">
                  {formatShortDateString(move.to.date)} {move.to.start}
                </span>
              ) : (
                <span className="text-magy-warning-text">{t('conflict.noRoom')}</span>
              )}
            </li>
          ))}
        </ul>
        <DialogFooter className="mt-2 flex-wrap gap-2">
          <Button variant="ghost" onClick={onUndo} className="text-magy-muted">
            {t('conflict.undo')}
          </Button>
          <Button variant="outline" onClick={onKeep}>
            {t('conflict.keep')}
          </Button>
          <Button onClick={onApply} disabled={!canApply}>
            {t('conflict.apply')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
