import { ChevronDownIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { TaskActions } from '../task-card/TaskActions';
import { TaskCompletionControl } from '../task-card/TaskCompletionControl';
import type { TodayEntry } from '../../types';
import { SubtaskTiles } from './SubtaskTiles';

interface TodayRowProps {
  entry: TodayEntry;
  isExpanded: boolean;
  onToggle: () => void;
}

export const TodayRow: React.FC<TodayRowProps> = ({ entry, isExpanded, onToggle }) => {
  const t = useT();
  const { task, start, ranges, totalMinutes, minutes } = entry;
  const range = ranges && ranges.length > 0 ? ranges.join(', ') : start;
  const duration = totalMinutes || minutes;
  const done = task.subtasks.filter((subtask) => subtask.isCompleted).length;

  return (
    <div className="group border-t border-magy-border">
      <div className="flex items-center gap-3 px-3 sm:px-5 py-2 min-h-16">
        <TaskCompletionControl task={task} />
        {range && <span className="hidden sm:inline max-w-44 shrink-0 text-sm tabular-nums text-magy-muted">{range}</span>}
        <div className="flex-1 min-w-0">
          <p className="text-base sm:text-lg font-semibold text-magy-text [overflow-wrap:anywhere]">{task.title}</p>
          <p className="flex flex-wrap gap-x-3 text-xs text-magy-muted">
            {range && <span className="sm:hidden tabular-nums">{range}</span>}
            {!!task.streak && <span>{t('tasks.today.streak', { n: task.streak })}</span>}
            {duration > 0 && <span>{formatDuration(duration)}</span>}
          </p>
        </div>
        {task.subtasks.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={isExpanded}
            aria-label={t('tasks.today.steps', { done, total: task.subtasks.length })}
            onClick={onToggle}
            className="shrink-0 gap-1.5 border border-magy-border text-magy-teal-text tabular-nums"
          >
            <span className="sm:hidden">
              {done}/{task.subtasks.length}
            </span>
            <span className="hidden sm:inline">{t('tasks.today.steps', { done, total: task.subtasks.length })}</span>
            <ChevronDownIcon className={cn('size-4 transition-transform', isExpanded && 'rotate-180')} />
          </Button>
        )}
        <TaskActions task={task} />
      </div>
      {isExpanded && task.subtasks.length > 0 && (
        <div className="px-3 sm:px-5 pb-4">
          <SubtaskTiles task={task} />
        </div>
      )}
    </div>
  );
};
