import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import type { TodayEntry } from '../../types';
import { TodayRow } from './TodayRow';

export const UpcomingList: React.FC<{ entries: TodayEntry[] }> = ({ entries }) => {
  const t = useT();
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const firstWithSteps = entries.find((entry) => entry.task.subtasks.length > 0)?.task.id;

  return (
    <section className="flex-1 flex flex-col rounded-2xl border border-magy-border bg-magy-surface">
      <h3 className="p-5 text-xs font-bold uppercase text-magy-muted">{t('tasks.today.upcoming')}</h3>
      {entries.length === 0 && <p className="px-5 pb-5 text-magy-muted">{t('tasks.today.nothingLeft')}</p>}
      {entries.map((entry) => {
        const { id } = entry.task;
        const isExpanded = toggled[id] ?? id === firstWithSteps;
        return (
          <TodayRow
            key={id}
            entry={entry}
            isExpanded={isExpanded}
            onToggle={() => setToggled((current) => ({ ...current, [id]: !isExpanded }))}
          />
        );
      })}
    </section>
  );
};
