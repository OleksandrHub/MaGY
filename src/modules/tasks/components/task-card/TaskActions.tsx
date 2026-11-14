import React from 'react';
import { toast } from 'sonner';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CopyIcon,
  PencilIcon,
  PinIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useTaskStore } from '@/store/useTaskStore';
import { useDashboardStore } from '@/modules/dashboard/store/useDashboardStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { useTaskDialogStore } from '../../store/useTaskDialogStore';
import type { Task } from '../../types';

// #region Component

// Icon buttons in the card header: pin, archive, duplicate, share, edit, delete.
// On a phone they drop to their own row: six of them beside the title left
// almost no width for it.
export const TaskActions: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const setTaskArchived = useTaskStore((state) => state.setTaskArchived);
  const duplicateTask = useTaskStore((state) => state.duplicateTask);
  const isPinned = useDashboardStore((state) => state.pinnedTaskIds.includes(task.id));
  const pinTask = useDashboardStore((state) => state.pinTask);
  const unpinTask = useDashboardStore((state) => state.unpinTask);
  const openDialog = useTaskDialogStore((state) => state.open);
  const communityEnabled = useCommunityEnabled();

  const handlePinToggle = () => {
    if (isPinned) {
      unpinTask(task.id);
      toast.success(t('toast.taskUnpinned'));
    } else {
      pinTask(task.id);
      toast.success(t('toast.taskPinned'));
    }
  };

  const archiveLabel = task.isArchived ? t('task.unarchive.aria') : t('task.archive.aria');
  const pinLabel = isPinned ? t('dashboard.today.unpin') : t('dashboard.today.pin');

  return (
    <div className="flex items-center gap-1 shrink-0 max-sm:w-full max-sm:justify-end">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={handlePinToggle}
        aria-label={pinLabel}
        title={pinLabel}
        aria-pressed={isPinned}
        className={isPinned ? 'text-magy-lime-text' : 'text-magy-muted hover:text-magy-lime-text'}
      >
        <PinIcon className="size-4" fill={isPinned ? 'currentColor' : 'none'} />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setTaskArchived(task.id, !task.isArchived)}
        aria-label={archiveLabel}
        title={archiveLabel}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        {task.isArchived ? <ArchiveRestoreIcon className="size-4" /> : <ArchiveIcon className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => duplicateTask(task.id)}
        aria-label={t('task.duplicate.aria')}
        title={t('task.duplicate.aria')}
        className="text-magy-muted hover:text-magy-teal-text"
      >
        <CopyIcon />
      </Button>
      {communityEnabled && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => openDialog('share', task)}
          aria-label={t('task.share.aria')}
          title={t('task.share.aria')}
          className="text-magy-muted hover:text-magy-violet-text"
        >
          <Share2Icon className="size-4" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => openDialog('edit', task)}
        aria-label={t('task.edit.aria')}
        className="text-magy-muted hover:text-magy-lime-text"
      >
        <PencilIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => openDialog('delete', task)}
        aria-label={t('task.delete.aria')}
        className="text-magy-muted hover:text-magy-error-text"
      >
        <Trash2Icon />
      </Button>
    </div>
  );
};

// #endregion
