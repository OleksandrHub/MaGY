import React, { useState } from 'react';
import { toast } from 'sonner';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { ArchiveIcon, ArchiveRestoreIcon } from 'lucide-react';
import { ArchiveAllDialog } from './ArchiveAllDialog';
import { TaskFilter } from '../types';
import type { TaskListActionsProps } from '../types';

// #region Component

export const TaskListActions: React.FC<TaskListActionsProps> = ({ filter, visibleTasks }) => {
  const t = useT();
  const archiveAll = useTaskStore((state) => state.archiveAll);
  const unarchiveAll = useTaskStore((state) => state.unarchiveAll);
  const [confirming, setConfirming] = useState(false);

  const archivable = visibleTasks.filter((task) => !task.isArchived);
  const isArchiveView = filter === TaskFilter.Archived;

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {/* The archive view itself has nothing left to archive. */}
      {!isArchiveView && archivable.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setConfirming(true)}
          className="text-xs border-magy-border text-magy-muted"
        >
          <ArchiveIcon className="size-3.5 mr-1.5" />
          {t('tasks.archiveAll', { n: archivable.length })}
        </Button>
      )}

      {/* Restoring is not destructive, so it needs no confirmation dialog. */}
      {isArchiveView && visibleTasks.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const restored = unarchiveAll(visibleTasks.map((task) => task.id));
            toast.success(t('tasks.unarchivedAll', { n: restored }));
          }}
          className="text-xs border-magy-border text-magy-muted"
        >
          <ArchiveRestoreIcon className="size-3.5 mr-1.5" />
          {t('tasks.unarchiveAll', { n: visibleTasks.length })}
        </Button>
      )}

      {/* One dialog for the whole list, never one per task (RULES.md rule 5). */}
      <ArchiveAllDialog
        open={confirming}
        count={archivable.length}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          const archived = archiveAll(archivable.map((task) => task.id));
          setConfirming(false);
          toast.success(t('tasks.archivedAll', { n: archived }));
        }}
      />
    </div>
  );
};

// #endregion
