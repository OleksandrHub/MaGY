import { useTaskStore } from '@/store/useTaskStore';
import { useT } from '@/i18n/useI18nStore';
import { CheckCircle2Icon } from 'lucide-react';
import { loggedMinutesToday } from '../utils';
import type { SessionStatsProps } from '../types';

// #region Component

export const SessionStats: React.FC<SessionStatsProps> = ({ taskId, focusMinutes }) => {
  const t = useT();
  const task = useTaskStore((state) => state.tasks.find((item) => item.id === taskId));

  if (!task) return null;

  const logged = loggedMinutesToday(task);
  const estimated = task.estimatedMinutes ?? 0;

  return (
    <div className="flex flex-col gap-1.5 rounded-md bg-magy-surface-2 px-3 py-2">
      <p className="text-xs text-magy-muted flex items-center gap-1">
        <CheckCircle2Icon className="size-3.5 text-magy-teal-primary shrink-0" />
        {t('pomodoro.loggingHint', { n: focusMinutes })}
      </p>
      <p className="text-xs text-magy-text">
        {t('pomodoro.task.loggedToday', { n: logged })}
        {estimated > 0 && ` · ${t('pomodoro.task.ofEstimate', { n: estimated })}`}
      </p>
    </div>
  );
};

// #endregion
