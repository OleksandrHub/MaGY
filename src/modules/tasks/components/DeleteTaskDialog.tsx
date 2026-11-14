import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useDashboardStore } from '@/modules/dashboard/store/useDashboardStore';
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

// #region Component

export const DeleteTaskDialog: React.FC<DeleteTaskDialogProps> = ({ task, open, onOpenChange }) => {
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const deleteTaskSeries = useTaskStore((state) => state.deleteTaskSeries);
  const unpinTask = useDashboardStore((state) => state.unpinTask);
  const t = useT();

  const close = () => onOpenChange(false);

  const handleDeleteOne = () => {
    deleteTask(task.id);
    unpinTask(task.id);
    close();
  };

  // A habit occurrence belongs to a series — deleting it can target one date or the whole habit.
  const seriesId = task.type === 'HABIT' ? task.seriesId : undefined;

  const handleDeleteSeries = () => {
    if (!seriesId) return;
    const memberIds = useTaskStore
      .getState()
      .tasks.filter((member) => member.seriesId === seriesId)
      .map((member) => member.id);
    deleteTaskSeries(seriesId);
    memberIds.forEach((id) => unpinTask(id));
    close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error-text">
            {t('delete.title')}
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm break-words pr-6">
            {seriesId
              ? t('delete.seriesDescription', { title: task.title })
              : t('delete.description', { title: task.title })}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col-reverse gap-2 border-magy-border bg-transparent sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={close}
            className="w-full text-magy-muted hover:text-magy-text sm:w-auto"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeleteOne}
            className="w-full bg-magy-error/70! text-magy-dark-bg! font-bold hover:bg-red-400! sm:w-auto"
          >
            {seriesId ? t('delete.onlyThisDate') : t('delete.confirm')}
          </Button>
          {seriesId && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteSeries}
              className="w-full bg-magy-error! text-magy-dark-bg! font-bold hover:bg-red-400! sm:w-auto"
            >
              {t('delete.wholeSeries')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
