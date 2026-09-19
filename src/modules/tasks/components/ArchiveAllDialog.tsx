import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { ArchiveAllDialogProps } from '../types';

// #region Component

export const ArchiveAllDialog: React.FC<ArchiveAllDialogProps> = ({
  open,
  count,
  onConfirm,
  onCancel,
}) => {
  const t = useT();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">
            {t('tasks.archiveAllTitle')}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted break-words">
          {t('tasks.archiveAllText', { n: count })}
        </p>
        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('tasks.cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="bg-magy-lime-primary! text-magy-dark-bg! font-bold"
          >
            {t('tasks.archiveAllAction')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
