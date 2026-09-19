import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { noteExcerpt } from '../utils';
import { DELETE_EXCERPT_LENGTH } from '../types';
import type { DeleteNoteDialogProps } from '../types';

// #region Component

export const DeleteNoteDialog: React.FC<DeleteNoteDialogProps> = ({
  note,
  onConfirm,
  onCancel,
}) => {
  const t = useT();

  return (
    <Dialog open={note !== undefined} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('notes.delete')}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted break-words">
          {t('notes.deleteText', {
            title: note ? noteExcerpt(note, DELETE_EXCERPT_LENGTH) : '',
          })}
        </p>
        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('notes.cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="bg-magy-error! text-magy-dark-bg! font-bold"
          >
            {t('notes.deleteAction')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
