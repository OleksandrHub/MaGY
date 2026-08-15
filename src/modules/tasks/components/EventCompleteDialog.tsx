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
      <DialogContent className="bg-[#1E1E1E] border border-[#333] text-magy-light-text font-body max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-teal-primary">
            Подію виконано ✅
          </DialogTitle>
          <DialogDescription className="text-gray-400 text-sm">
            «{task.title}» повторюється за подією. Оберіть дату наступного виконання або залиште
            задачу в «Незапланованих».
          </DialogDescription>
        </DialogHeader>

        <Calendar
          mode="single"
          onSelect={handlePickDate}
          className="bg-[#2C2C2C] rounded-md border border-[#333]"
        />

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-gray-400 hover:text-magy-light-text"
          >
            Скасувати
          </Button>
          <Button
            variant="outline"
            onClick={handleLeaveUnscheduled}
            className="border-magy-violet-primary/50 text-magy-violet-secondary hover:bg-[#333] hover:text-magy-light-text"
          >
            Залишити в незапланованих
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
