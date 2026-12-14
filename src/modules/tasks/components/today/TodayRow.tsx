import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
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
  const { task, start, minutes } = entry;
  const done = task.subtasks.filter((subtask) => subtask.isCompleted).length;

  return (
    <div className="group border-t border-magy-border">
      <div className="flex items-center gap-3 px-3 sm:px-5 py-2 min-h-16">
        <TaskCompletionControl task={task} />
        {start && <span className="hidden sm:inline w-12 shrink-0 text-sm tabular-nums text-magy-muted">{start}</span>}
        <div className="flex-1 min-w-0">
          <p className="text-base sm:text-lg font-semibold text-magy-text [overflow-wrap:anywhere]">{task.title}</p>
          <p className="flex flex-wrap gap-x-3 text-xs text-magy-muted">
            {start && <span className="sm:hidden tabular-nums">{start}</span>}
            {!!task.streak && <span>{t('tasks.today.streak', { n: task.streak })}</span>}
            {minutes > 0 && <span>{formatDuration(minutes)}</span>}
          </p>
        </div>
        {task.subtasks.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={isExpanded}
            aria-label={t('tasks.today.steps', { done, total: task.subtasks.length })}
            onClick={onToggle}
            className="shrink-0 text-magy-teal-text tabular-nums"
          >
            <span className="sm:hidden">
              {done}/{task.subtasks.length}
            </span>
            <span className="hidden sm:inline">{t('tasks.today.steps', { done, total: task.subtasks.length })}</span>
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
