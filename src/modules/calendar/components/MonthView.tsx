import React from 'react';
import type { Task } from '@/modules/tasks/types';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { WEEKDAY_KEYS, monthCells, formatDayLabel, allowDrop } from '../calendarUtils';
import { TaskChipList } from './TaskChip';
import type { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';

interface MonthViewProps {
  anchor: Date;
  tasksByDate: Map<string, Task[]>;
  projectsById: Map<string, { color: keyof typeof PROJECT_COLOR_HEX }>;
  onDrop: (e: React.DragEvent, date: Date) => void;
  onCreate: (date: Date) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onEdit: (task: Task) => void;
}

// Month grid: 6 rows × 7 columns, Monday-first, with per-day DnD + quick-add.
export const MonthView: React.FC<MonthViewProps> = ({
  anchor,
  tasksByDate,
  projectsById,
  onDrop,
  onCreate,
  onDragStart,
  onEdit,
}) => {
  const t = useT();
  const cells = monthCells(anchor);
  const currentMonth = anchor.getMonth();
  const today = todayDateString();

  return (
    <div className="bg-magy-surface border border-magy-border rounded-xl overflow-hidden">
      <div className="grid grid-cols-7 border-b border-magy-border">
        {WEEKDAY_KEYS.map((key) => (
          <div key={key} className="py-2 text-center text-xs font-bold text-magy-muted">
            {t(key)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((date) => {
          const key = toDateString(date);
          const dayTasks = tasksByDate.get(key) ?? [];
          const inMonth = date.getMonth() === currentMonth;
          const isToday = key === today;
          return (
            <div
              key={key}
              onDragOver={allowDrop}
              onDrop={(e) => onDrop(e, date)}
              className={`min-h-24 p-1.5 border-b border-r border-magy-border/60 transition-colors ${
                inMonth ? 'bg-magy-surface' : 'bg-magy-surface/40'
              } hover:bg-magy-surface-hover/50`}
            >
              <div className="flex items-center justify-between mb-1">
                <button
                  type="button"
                  onClick={() => onCreate(date)}
                  aria-label={t('calendar.addOnDay', { day: formatDayLabel(date) })}
                  className={`text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center cursor-pointer transition-colors ${
                    isToday
                      ? 'bg-magy-lime-primary! text-magy-dark-bg!'
                      : 'text-magy-muted hover:text-magy-text hover:bg-magy-surface-hover'
                  }`}
                >
                  {date.getDate()}
                </button>
                {dayTasks.length > 0 && (
                  <span className="text-[0.6875rem] text-magy-muted">{dayTasks.length}</span>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <TaskChipList
                  tasks={dayTasks.slice(0, 4)}
                  projectsById={projectsById}
                  onDragStart={onDragStart}
                  onEdit={onEdit}
                />
                {dayTasks.length > 4 && (
                  <span className="text-[0.6875rem] text-magy-violet-secondary-text pl-1">
                    +{dayTasks.length - 4}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
