import { toast } from 'sonner';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CheckCheckIcon,
  CopyIcon,
  MoreHorizontalIcon,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTaskDialogStore } from '../../store/useTaskDialogStore';
import type { Task } from '../../types';
import { isRecurringTask } from '../../recurring';

const ITEM_CLASS = 'cursor-pointer gap-2';
const HOVER_REVEAL_CLASS = 'md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 transition-opacity';

export const TaskActions: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const setTaskArchived = useTaskStore((state) => state.setTaskArchived);
  const duplicateTask = useTaskStore((state) => state.duplicateTask);
  const setTaskStatus = useTaskStore((state) => state.setTaskStatus);
  const isPinned = useDashboardStore((state) => state.pinnedTaskIds.includes(task.id));
  const pinTask = useDashboardStore((state) => state.pinTask);
  const unpinTask = useDashboardStore((state) => state.unpinTask);
  const openDialog = useTaskDialogStore((state) => state.open);
  const communityEnabled = useCommunityEnabled();

  const togglePin = () => {
    if (isPinned) unpinTask(task.id);
    else pinTask(task.id);
    toast.success(t(isPinned ? 'toast.taskUnpinned' : 'toast.taskPinned'));
  };

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {isPinned && <PinIcon className="size-3.5 text-magy-lime-text" fill="currentColor" aria-label={t('dashboard.today.unpin')} />}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => openDialog('edit', task)}
        aria-label={t('task.edit.aria')}
        title={t('task.edit.aria')}
        className={`text-magy-muted hover:text-magy-lime-text ${HOVER_REVEAL_CLASS}`}
      >
        <PencilIcon className="size-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('task.more.aria')}
              title={t('task.more.aria')}
              className="text-magy-muted hover:text-magy-text"
            >
              <MoreHorizontalIcon className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="bg-magy-surface border border-magy-border text-magy-text min-w-48">
          {isRecurringTask(task) && (
            <DropdownMenuItem onClick={() => setTaskStatus(task.id, 'COMPLETED')} className={ITEM_CLASS}>
              <CheckCheckIcon className="size-4" />
              {t('task.finishRecurring')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={togglePin} className={ITEM_CLASS}>
            <PinIcon className="size-4" />
            {t(isPinned ? 'dashboard.today.unpin' : 'dashboard.today.pin')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => duplicateTask(task.id)} className={ITEM_CLASS}>
            <CopyIcon className="size-4" />
            {t('task.duplicate.aria')}
          </DropdownMenuItem>
          {communityEnabled && (
            <DropdownMenuItem onClick={() => openDialog('share', task)} className={ITEM_CLASS}>
              <Share2Icon className="size-4" />
              {t('task.share.aria')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setTaskArchived(task.id, !task.isArchived)} className={ITEM_CLASS}>
            {task.isArchived ? <ArchiveRestoreIcon className="size-4" /> : <ArchiveIcon className="size-4" />}
            {t(task.isArchived ? 'task.unarchive.aria' : 'task.archive.aria')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => openDialog('delete', task)} className={`${ITEM_CLASS} text-magy-error-text`}>
            <Trash2Icon className="size-4" />
            {t('task.delete.aria')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
