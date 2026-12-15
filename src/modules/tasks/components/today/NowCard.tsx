import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { TaskActions } from '../task-card/TaskActions';
import type { TodayEntry } from '../../types';
import { minutesFromClock } from '../../utils';
import { NowActions } from './NowActions';
import { SubtaskTiles } from './SubtaskTiles';

interface NowCardProps {
  entry?: TodayEntry;
  now: number;
}

const SHELL = 'group flex-1 flex flex-col justify-between gap-6 rounded-2xl border bg-magy-surface p-4 sm:p-6 lg:p-8';

export const NowCard: React.FC<NowCardProps> = ({ entry, now }) => {
  const t = useT();

  if (!entry?.start) {
    return (
      <section className={`${SHELL} border-magy-border`}>
        <p className="m-auto text-magy-muted">{t('tasks.today.free')}</p>
      </section>
    );
  }

  const { task, start, end, minutes, ranges } = entry;
  const elapsed = now - (minutesFromClock(start) ?? now);

  return (
    <section className={`${SHELL} border-magy-lime-primary`}>
      <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
        <span className="text-magy-lime-text">{t('tasks.today.now', { time: `${start}–${end}` })}</span>
        <span className="text-magy-muted">{t('tasks.today.left', { time: formatDuration(minutes - elapsed) })}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-2xl sm:text-4xl font-heading font-bold text-magy-text [overflow-wrap:anywhere]">{task.title}</h3>
            <TaskActions task={task} />
          </div>
          {ranges && ranges.length > 1 && <p className="text-sm tabular-nums text-magy-muted">{ranges.join(', ')}</p>}
          {!!task.streak && <p className="text-sm text-magy-muted">{t('tasks.today.streak', { n: task.streak })}</p>}
        </div>
        <NowActions task={task} />
      </div>
      {task.subtasks.length > 0 && <SubtaskTiles task={task} />}
      <div className="h-1.5 rounded-full bg-magy-surface-2">
        <div
          className="h-full rounded-full bg-magy-teal-primary"
          style={{ width: `${Math.min(100, (elapsed / minutes) * 100)}%` }}
        />
      </div>
    </section>
  );
};
