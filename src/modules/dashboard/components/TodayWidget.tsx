import React from 'react';
import type { Task } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { formatShortDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PinIcon, SunIcon, ArrowUpIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TodayWidgetProps {
  tasks: Task[];
  /** Task ids pinned to Today by the user (My Day). */
  pinnedTaskIds: string[];
  onPin: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
  /** Called when the user taps «go to tasks». */
  onNavigateTasks?: () => void;
}

/**
 * «Today's Focus» widget: every active task that is due today, pinned to My
 * Day, or overdue. Quick checkbox to complete, pin toggle for manual focus.
 * Overdue tasks are grouped on top and highlighted.
 */
export const TodayWidget: React.FC<TodayWidgetProps> = ({
  tasks,
  pinnedTaskIds,
  onPin,
  onUnpin,
  onNavigateTasks,
}) => {
  const t = useT();
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const today = todayDateString();

  const active = tasks.filter((task) => !task.isCompleted && !task.isArchived);
  const isOverdue = (task: Task) => !!task.dueDate && task.dueDate < today;
  const isDueToday = (task: Task) => task.dueDate === today;
  const isPinned = (task: Task) => pinnedTaskIds.includes(task.id);

  /** Overdue first, then pinned, then due today, then the rest (unscheduled pins). */
  const ordered = [...active].sort((a, b) => {
    const score = (task: Task) => (isOverdue(task) ? 0 : isPinned(task) ? 1 : isDueToday(task) ? 2 : 3);
    return score(a) - score(b) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
  });
  const shown = ordered.filter((task) => isOverdue(task) || isDueToday(task) || isPinned(task));

  const navigate = () => {
    if (onNavigateTasks) onNavigateTasks();
  };

  return (
    <div className="flex flex-col gap-1.5">
      {shown.length === 0 ? (
        <p className="text-sm text-magy-muted py-2">{t('dashboard.today.empty')}</p>
      ) : (
        shown.map((task) => (
          <div
            key={task.id}
            className={cn(
              'flex items-center gap-2 rounded-md px-1 -mx-1 py-1',
              isOverdue(task) && 'bg-magy-error/10 rounded'
            )}
          >
            <Checkbox
              checked={task.isCompleted}
              onCheckedChange={() => toggleTask(task.id)}
              className="border-magy-violet-primary! data-[state=checked]:bg-magy-lime-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
            />
            <button
              type="button"
              onClick={navigate}
              className={cn(
                'flex-1 text-left text-sm font-body min-w-0 truncate cursor-pointer',
                isOverdue(task) ? 'text-magy-error-text' : 'text-magy-text'
              )}
              title={task.title}
            >
              {task.title}
            </button>
            {isOverdue(task) ? (
              <Badge className="bg-magy-error! text-magy-dark-bg! font-bold shrink-0">
                ⚠️ {formatShortDateString(task.dueDate ?? today)}
              </Badge>
            ) : isDueToday(task) ? (
              <Badge className="bg-magy-lime-primary! text-magy-dark-bg! font-bold shrink-0">
                {t('task.dueToday').trim()}
              </Badge>
            ) : (
              <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold shrink-0">
                <PinIcon className="size-3" /> {t('dashboard.today.pinned')}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => (isPinned(task) ? onUnpin(task.id) : onPin(task.id))}
              aria-label={isPinned(task) ? t('dashboard.today.unpin') : t('dashboard.today.pin')}
              className={cn(
                'shrink-0',
                isPinned(task) ? 'text-magy-lime-text' : 'text-magy-muted hover:text-magy-lime-text'
              )}
            >
              <PinIcon className="size-3.5" />
            </Button>
          </div>
        ))
      )}
    </div>
  );
};

/** Small header icon used by the widget title. */
export const TodayHeaderIcon: React.FC = () => <SunIcon className="size-4 text-magy-lime-text" />;

/** Empty-state icon for the widget header area. */
export const TodayOverdueIcon: React.FC = () => <ArrowUpIcon className="size-4 text-magy-error-text" />;
