import { useT } from '@/i18n/useI18nStore';
import { TaskCompletionControl } from '../task-card/TaskCompletionControl';
import type { TodayEntry } from '../../types';

export const DoneColumn: React.FC<{ entries: TodayEntry[] }> = ({ entries }) => {
  const t = useT();

  return (
    <section className="rounded-2xl border border-magy-border bg-magy-surface px-5 pb-3 lg:max-h-[28rem] overflow-y-auto">
      <h3 className="py-4 text-xs font-bold uppercase text-magy-muted">
        {t('tasks.today.completed', { n: entries.length })}
      </h3>
      {entries.map(({ task, start }) => (
        <div key={task.id} className="flex items-center gap-3 min-h-12 border-t border-magy-border text-magy-muted">
          <TaskCompletionControl task={task} />
          <span className="w-12 shrink-0 text-sm tabular-nums">{start}</span>
          <span className="flex-1 min-w-0 line-through break-words">{task.title}</span>
        </div>
      ))}
    </section>
  );
};
