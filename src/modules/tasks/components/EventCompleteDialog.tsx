import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString } from '../dateUtils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';

interface EventCompleteDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EventCompleteDialog: React.FC<EventCompleteDialogProps> = ({ task, open, onOpenChange }) => {
  const { completeEventTask } = useTaskStore();
  const t = useT();

  const handlePickDate = (date: Date | undefined) => {
    if (!date) return;
    completeEventTask(task.id, toDateString(date));
    onOpenChange(false);
  };

  const handleLeaveUnscheduled = () => {
    completeEventTask(task.id, undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-teal-text">
            {t('event.title')}
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm">
            {t('event.description', { title: task.title })}
          </DialogDescription>
        </DialogHeader>

        <Calendar
          mode="single"
          onSelect={handlePickDate}
          className="bg-magy-surface-2 rounded-md border border-magy-border"
        />

        <p className="text-[11px] text-magy-muted -mt-1">{t('event.savedToHistory')}</p>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('event.cancel')}
          </Button>
          <Button
            variant="outline"
            onClick={handleLeaveUnscheduled}
            className="border-magy-violet-primary/50 text-magy-violet-secondary-text hover:bg-magy-surface-hover hover:text-magy-text"
          >
            {t('event.leaveUnscheduled')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
