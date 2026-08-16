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
  const { deleteTask, deleteTaskSeries } = useTaskStore();
  const t = useT();

  const close = () => onOpenChange(false);

  const handleDeleteOne = () => {
    deleteTask(task.id);
    close();
  };

  /** A habit occurrence belongs to a series — deleting it can target one date or the whole habit. */
  const seriesId = task.type === 'HABIT' ? task.seriesId : undefined;

  const handleDeleteSeries = () => {
    if (seriesId) deleteTaskSeries(seriesId);
    close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('delete.title')}
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm">
            {seriesId
              ? t('delete.seriesDescription', { title: task.title })
              : t('delete.description', { title: task.title })}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {seriesId && (
            <Button
              variant="destructive"
              onClick={handleDeleteSeries}
              className="bg-magy-error! text-magy-dark-bg! font-bold hover:bg-red-400! sm:order-3"
            >
              {t('delete.wholeSeries')}
            </Button>
          )}
          <Button
            variant="destructive"
            onClick={handleDeleteOne}
            className="bg-magy-error/70! text-magy-dark-bg! font-bold hover:bg-red-400! sm:order-2"
          >
            {seriesId ? t('delete.onlyThisDate') : t('delete.confirm')}
          </Button>
          <Button
            variant="ghost"
            onClick={close}
            className="text-magy-muted hover:text-magy-text sm:order-1"
          >
            {t('delete.cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
