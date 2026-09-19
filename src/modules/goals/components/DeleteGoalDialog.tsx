import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { DeleteGoalDialogProps } from '../types';

// #region Component

export const DeleteGoalDialog: React.FC<DeleteGoalDialogProps> = ({
  goal,
  onConfirm,
  onCancel,
}) => {
  const t = useT();

  return (
    <Dialog open={goal !== undefined} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('goals.deleteTitle')}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted">
          {t('goals.deleteConfirm', { title: goal?.title ?? '' })}
        </p>
        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="bg-magy-error! text-magy-dark-bg! font-bold"
          >
            {t('goals.deleteAction')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
