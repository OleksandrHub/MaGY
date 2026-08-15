import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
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
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-teal-text">
            Подію виконано ✅
          </DialogTitle>
          <DialogDescription className="text-magy-muted text-sm">
            «{task.title}» повторюється за подією. Оберіть дату наступного виконання або залиште
            задачу в «Незапланованих».
          </DialogDescription>
        </DialogHeader>

        <Calendar
          mode="single"
          onSelect={handlePickDate}
          className="bg-magy-surface-2 rounded-md border border-magy-border"
        />

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            Скасувати
          </Button>
          <Button
            variant="outline"
            onClick={handleLeaveUnscheduled}
            className="border-magy-violet-primary/50 text-magy-violet-secondary-text hover:bg-magy-surface-hover hover:text-magy-text"
          >
            Залишити в незапланованих
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
