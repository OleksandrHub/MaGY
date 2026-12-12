import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { cn } from '@/lib/utils';
import { useSlotStore } from '@/modules/planner/store/useSlotStore';
import { currentWeekDates, weekProgressOf } from '@/modules/planner/weekProgress';
import type { Task } from '../../types';

export const WeeklyProgressBadge: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const slots = useSlotStore((state) => state.slots);
  const progress = weekProgressOf(task, slots, currentWeekDates());
  const isComplete = progress.targetTimes > 0 && progress.doneTimes >= progress.targetTimes;

  return (
    <span
      className={cn(
        'shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums',
        isComplete ? 'border-magy-lime-primary/50 text-magy-lime-text' : 'border-magy-border text-magy-muted'
      )}
      title={t('task.weekProgress', {
        done: formatDuration(progress.doneMinutes),
        target: formatDuration(progress.targetMinutes),
      })}
    >
      {progress.doneTimes}/{progress.targetTimes}
    </span>
  );
};
