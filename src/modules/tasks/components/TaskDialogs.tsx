import React from 'react';
import { useTaskDialogStore } from '../store/useTaskDialogStore';
import { EditTaskModal } from './EditTaskModal';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { EventCompleteDialog } from './EventCompleteDialog';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';

// #region Internal helpers

const taskEmoji = (type: string): string =>
  type === 'HABIT' ? '🔄' : type === 'EVENT_TRIGGERED' ? '🔁' : '✅';

// #endregion

// #region Component

export const TaskDialogs: React.FC = () => {
  const kind = useTaskDialogStore((state) => state.kind);
  const task = useTaskDialogStore((state) => state.task);
  const close = useTaskDialogStore((state) => state.close);

  if (!kind || !task) return null;

  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };

  switch (kind) {
    case 'edit':
      return <EditTaskModal task={task} open onOpenChange={onOpenChange} />;
    case 'delete':
      return <DeleteTaskDialog task={task} open onOpenChange={onOpenChange} />;
    case 'eventComplete':
      return <EventCompleteDialog task={task} open onOpenChange={onOpenChange} />;
    case 'share':
      return (
        <ShareEntityDialog
          open
          onOpenChange={onOpenChange}
          entityType="TASK"
          entityId={task.id}
          entityTitle={task.title}
          entityEmoji={taskEmoji(task.type)}
          entityContent={task.description}
        />
      );
  }
};

// #endregion
