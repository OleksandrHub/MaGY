import { useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { TASK_GROUP_LABEL_KEY, TaskGroupKey } from '../../types';
import type { Task, TaskGroup } from '../../types';
import { repeatsOf } from '../../taskRepeats';
import { RepeatGroupRow } from './RepeatGroupRow';
import { HabitSeriesRow } from './HabitSeriesRow';
import { TaskListRow } from './TaskListRow';

interface TaskListSectionProps {
  group: TaskGroup;
  isInitiallyOpen: boolean;
  isForcedOpen: boolean;
}

export const TaskListSection: React.FC<TaskListSectionProps> = ({ group, isInitiallyOpen, isForcedOpen }) => {
  const t = useT();
  const [isToggledOpen, setOpen] = useState(isInitiallyOpen);
  const isOpen = isForcedOpen || isToggledOpen;
  const isOverdue = group.key === TaskGroupKey.Overdue;

  const renderRow = (task: Task) =>
    task.seriesId ? <HabitSeriesRow key={task.id} task={task} /> : <TaskListRow key={task.id} task={task} />;

  return (
    <section
      className={cn(
        'rounded-2xl border bg-magy-surface',
        isOverdue ? 'border-dashed border-magy-warning' : 'border-magy-border'
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex w-full items-center justify-between gap-3 px-5 py-4 text-xs font-bold uppercase cursor-pointer',
          isOverdue ? 'text-magy-warning-text' : 'text-magy-muted'
        )}
      >
        {t(TASK_GROUP_LABEL_KEY[group.key])} · {group.tasks.length}
        <ChevronDownIcon className={cn('size-4 transition-transform', isOpen && 'rotate-180')} />
      </button>
      {isOpen && (
        <div className="xl:max-h-[65dvh] xl:overflow-y-auto overflow-x-hidden">
          {group.key === TaskGroupKey.Archived
            ? repeatsOf(group.tasks).map((repeats) =>
                repeats.length > 1 ? <RepeatGroupRow key={repeats[0].id} tasks={repeats} /> : renderRow(repeats[0])
              )
            : group.tasks.map(renderRow)}
        </div>
      )}
    </section>
  );
};
