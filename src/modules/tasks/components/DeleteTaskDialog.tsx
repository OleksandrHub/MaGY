import React from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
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

  const handleConfirm = () => {
    deleteTask(task.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1E1E1E] border border-[#333] text-magy-light-text font-body max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-error">
            Видалити задачу?
          </DialogTitle>
          <DialogDescription className="text-gray-400 text-sm">
            Задача «{task.title}» та всі її підзадачі будуть видалені безповоротно. Цю дію неможливо
            скасувати.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-gray-400 hover:text-magy-light-text"
          >
            Скасувати
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            className="bg-magy-error text-magy-dark-bg font-bold hover:bg-red-400"
          >
            Так, видалити
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
