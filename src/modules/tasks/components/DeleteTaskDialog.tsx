import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface DeleteTaskDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DeleteTaskDialog: React.FC<DeleteTaskDialogProps> = ({ task, open, onOpenChange }) => {
  const { deleteTask } = useTaskStore();
  const t = useT();

  const handleConfirm = () => {
    deleteTask(task.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('delete.title')}
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm">
            {t('delete.description', { title: task.title })}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            className="bg-magy-error! text-magy-dark-bg! font-bold hover:bg-red-400!"
          >
            {t('delete.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
