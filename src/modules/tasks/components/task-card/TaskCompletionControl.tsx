import React from 'react';
import { Loader2Icon, PlayIcon } from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useTaskDialogStore } from '../../store/useTaskDialogStore';
import type { Task } from '../../types';
import { getOneTimeStatus } from './oneTimeStatus';

// #region Component

// The control at the start of the card title: start / in-progress spinner /
// checkbox for a one-time task, a plain checkbox for habits and events.
export const TaskCompletionControl: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const setTaskStatus = useTaskStore((state) => state.setTaskStatus);
  const openDialog = useTaskDialogStore((state) => state.open);

  if (task.type !== 'ONE_TIME') {
    const handleToggle = () => {
      // Completing an event asks when the next occurrence happens.
      if (task.type === 'EVENT_TRIGGERED' && !task.isCompleted) {
        openDialog('eventComplete', task);
        return;
      }
      toggleTask(task.id);
    };
    return (
      <Checkbox
        checked={task.isCompleted}
        onCheckedChange={handleToggle}
        className="border-magy-violet-primary! data-[state=checked]:bg-magy-lime-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
      />
    );
  }

  const status = getOneTimeStatus(task);

  if (status === 'TODO') {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setTaskStatus(task.id, 'IN_PROGRESS')}
        aria-label={t('task.start')}
        title={t('task.start')}
        className="shrink-0 text-magy-violet-primary! hover:text-magy-violet-secondary!"
      >
        <PlayIcon className="size-5" />
      </Button>
    );
  }

  if (status === 'IN_PROGRESS') {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setTaskStatus(task.id, 'COMPLETED')}
        aria-label={t('task.complete')}
        title={t('task.complete')}
        className="shrink-0 text-magy-teal-primary! hover:text-magy-teal-secondary!"
      >
        <Loader2Icon className="size-5 animate-spin" />
      </Button>
    );
  }

  return (
    <Checkbox
      checked
      onCheckedChange={() => setTaskStatus(task.id, 'TODO')}
      className="border-magy-lime-primary! data-[state=checked]:bg-magy-lime-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
    />
  );
};

// #endregion
