import React from 'react';
import { useTaskDialogStore } from '../store/useTaskDialogStore';
import { EditTaskModal } from './EditTaskModal';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { EventCompleteDialog } from './EventCompleteDialog';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ShareEntityType } from '@/types';

// #region Internal helpers

const taskEmoji = (type: string): string =>
  type === 'HABIT' ? '🔄' : type === 'EVENT_TRIGGERED' ? '🔁' : '✅';

// #endregion

// #region Component

export const TaskDialogs: React.FC = () => {
  const kind = useTaskDialogStore((state) => state.kind);
  const task = useTaskDialogStore((state) => state.task);
  const close = useTaskDialogStore((state) => state.close);
  const communityEnabled = useCommunityEnabled();

  if (!kind || !task) return null;

  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };

  switch (kind) {
    case 'edit':
      return <EditTaskModal key={task.id} task={task} open onOpenChange={onOpenChange} />;
    case 'delete':
      return <DeleteTaskDialog key={task.id} task={task} open onOpenChange={onOpenChange} />;
    case 'eventComplete':
      return <EventCompleteDialog key={task.id} task={task} open onOpenChange={onOpenChange} />;
    case 'share':
      if (!communityEnabled) return null;
      return (
        <ShareEntityDialog
          key={task.id}
          open
          onOpenChange={onOpenChange}
          entityType={ShareEntityType.Task}
          entityId={task.id}
          entityTitle={task.title}
          entityEmoji={taskEmoji(task.type)}
          entityContent={task.description}
        />
      );
  }
};

// #endregion
