import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useMinuteOfDay } from '@/hooks/useMinuteOfDay';
import { todayDateString } from '../../dateUtils';
import { todayBoardOf } from '../../todayBoard';
import type { Task } from '../../types';
import { DoneColumn } from './DoneColumn';
import { NowCard } from './NowCard';
import { QuickAddTask } from './QuickAddTask';
import { TodayRow } from './TodayRow';
import { UpcomingList } from './UpcomingList';

export const TodayBoard: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
  const now = useMinuteOfDay();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { current, upcoming, done, overdue } = todayBoardOf(tasks, todayDateString(), now);

  return (
    <div className="flex flex-col gap-6 lg:min-h-[calc(100dvh-16rem)]">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 min-w-0 lg:col-span-2">
          <NowCard entry={current} now={now} />
          {overdue.length > 0 && (
            <section className="rounded-2xl border border-dashed border-magy-warning">
              <h3 className="px-5 py-3 text-xs font-bold uppercase text-magy-warning-text">{t('tasks.today.overdue')}</h3>
              {overdue.map((task) => (
                <TodayRow
                  key={task.id}
                  entry={{ task, minutes: 0 }}
                  isExpanded={expandedId === task.id}
                  onToggle={() => setExpandedId((id) => (id === task.id ? null : task.id))}
                />
              ))}
            </section>
          )}
          <QuickAddTask />
        </div>
        <DoneColumn entries={done} />
      </div>
      <UpcomingList entries={upcoming} />
    </div>
  );
};
