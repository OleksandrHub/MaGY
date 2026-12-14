import { useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { TASKS_CUSTOMIZATION } from '../../customization';
import type { Task } from '../../types';
import { DecomposeHint } from '../task-card/DecomposeHint';
import { SubtaskTiles } from '../today/SubtaskTiles';
import { TaskActions } from '../task-card/TaskActions';
import { TaskBadges } from '../task-card/TaskBadges';
import { TaskCompletionControl } from '../task-card/TaskCompletionControl';
import { TaskFooterActions } from '../task-card/TaskFooterActions';

const META_CLASS =
  'flex flex-wrap items-center gap-x-3 [&>div]:mt-0 [&>div]:gap-x-3 [&>div:empty]:hidden [&>div>span]:h-5 [&>div>span]:border-0 [&>div>span]:bg-transparent [&>div>span]:px-0';

interface TaskListRowProps {
  task: Task;
  switcher?: React.ReactNode;
}

export const TaskListRow: React.FC<TaskListRowProps> = ({ task, switcher }) => {
  const t = useT();
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  const [isExpanded, setExpanded] = useState(false);
  const hasSteps = values.showSubtasks && task.subtasks.length > 0;
  const done = task.subtasks.filter((subtask) => subtask.isCompleted).length;
  const isOpen = !task.isArchived && !task.isCompleted;

  const canExpand = isOpen || !!switcher || hasSteps;
  const toggle = () => setExpanded((value) => !value);
  return (
    <div className="group border-t border-magy-border px-3 sm:px-5 py-2">
      <div className="flex items-center gap-3 min-h-11">
        <TaskCompletionControl task={task} />
        <div className={cn('flex-1 min-w-0', canExpand && 'cursor-pointer')} onClick={canExpand ? toggle : undefined}>
          <p
            className={cn(
              'font-semibold [overflow-wrap:anywhere]',
              task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'
            )}
          >
            {task.title}
          </p>
          <div className={META_CLASS}>
            <TaskBadges task={task} />
            {hasSteps && (
              <span className="text-xs text-magy-teal-text">
                {t('tasks.today.steps', { done, total: task.subtasks.length })}
              </span>
            )}
          </div>
        </div>
        <TaskActions task={task} />
        {canExpand && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-expanded={isExpanded}
            aria-label={t('task.details.aria')}
            onClick={toggle}
            className="text-magy-muted"
          >
            <ChevronDownIcon className={cn('size-4 transition-transform', isExpanded && 'rotate-180')} />
          </Button>
        )}
      </div>
      {isExpanded && canExpand && (
        <div className="flex flex-col gap-2 pl-7 pb-2">
          {(switcher || isOpen) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">{switcher}</div>
              {isOpen && (
                <div className="ml-auto [&>div]:mt-0 [&>div]:flex-wrap">
                  <TaskFooterActions task={task} />
                </div>
              )}
            </div>
          )}
          {hasSteps && <SubtaskTiles task={task} />}
          {values.showDecomposeHint && !task.isArchived && <DecomposeHint task={task} />}
        </div>
      )}
    </div>
  );
};
