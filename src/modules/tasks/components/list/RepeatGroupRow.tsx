import { useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatShortDateString } from '../../dateUtils';
import { baseNameOf, repeatDateOf } from '../../taskRepeats';
import type { Task } from '../../types';
import { TaskActions } from '../task-card/TaskActions';

export const RepeatGroupRow: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
  const [isOpen, setOpen] = useState(false);
  const name = baseNameOf(tasks[0].title);
  const dateLabel = (task: Task) => {
    const date = repeatDateOf(task);
    return date ? formatShortDateString(date) : '—';
  };

  return (
    <div className="border-t border-magy-border">
      <Button
        variant="ghost"
        aria-expanded={isOpen}
        onClick={() => setOpen((value) => !value)}
        className="w-full h-auto min-h-14 justify-start gap-3 rounded-none px-3 sm:px-5 py-2 whitespace-normal text-left"
      >
        <span className="min-w-0 font-semibold text-magy-text [overflow-wrap:anywhere]">{name}</span>
        <span className="text-xs text-magy-muted">{t('tasks.repeats', { n: tasks.length })}</span>
        <ChevronDownIcon className={cn('ml-auto size-4 text-magy-muted transition-transform', isOpen && 'rotate-180')} />
      </Button>
      {isOpen && (
        <div className="grid gap-x-6 px-3 sm:px-5 pb-3 grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
          {tasks.map((task) => (
            <div key={task.id} className="group flex items-center gap-3 min-h-10 border-t border-magy-border">
              <span className="w-16 shrink-0 text-sm tabular-nums text-magy-text">{dateLabel(task)}</span>
              <span className="flex-1 min-w-0 truncate text-xs text-magy-muted" title={task.title}>
                {task.title === name ? '' : task.title}
              </span>
              <TaskActions task={task} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
