import React from 'react';
import type { Task } from '@/modules/tasks/types';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { HOURS, WEEKDAY_KEYS, dayIndexOf, parseTime, allowDrop, blockChains } from '../calendarUtils';
import { TaskChip, TaskChipList, taskColorHex } from './TaskChip';
import type { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { SlotChip } from '@/modules/schedule/components/SlotChip';
import type { SlotLayer } from '@/modules/schedule/types';

// #region Types

// Grid row height in px — one hour of the time grid.
const HOUR_HEIGHT = 64;
const MIN_BLOCK_HEIGHT = 20;

interface TimeGridViewProps {
  // The days to render: 7 for week view, 1 for day view.
  days: Date[];
  tasksByDate: Map<string, Task[]>;
  projectsById: Map<string, { color: keyof typeof PROJECT_COLOR_HEX }>;
  onMinuteDrop: (e: React.DragEvent, date: Date, hour: number) => void;
  onCreate: (date: Date) => void;
  // blockStart is the grabbed block's start, so a multi-block plan shifts
  // around the block the user holds — see docs/dev/task-time-blocks.md.
  onDragStart: (e: React.DragEvent, taskId: string, blockStart?: string) => void;
  onEdit: (task: Task) => void;
  slotLayer?: SlotLayer;
}

// #endregion

// #region Component

const GRID_CLASS = 'grid grid-cols-[2.75rem_repeat(var(--day-count),minmax(0,1fr))] sm:grid-cols-[4rem_repeat(var(--day-count),minmax(0,1fr))]';

const gridColumns = (dayCount: number): React.CSSProperties =>
  ({ '--day-count': dayCount }) as React.CSSProperties;

// Week / day views share one hour grid: hour labels on the left, a relative
// day column per day. Every time block gets its own positioned chip; a task
// without blocks falls back to its scheduled time plus estimate.
export const TimeGridView: React.FC<TimeGridViewProps> = ({
  days,
  tasksByDate,
  projectsById,
  onMinuteDrop,
  onCreate,
  onDragStart,
  onEdit,
  slotLayer,
}) => {
  const t = useT();
  const today = todayDateString();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-magy-border bg-magy-surface">
      {/* Day headers */}
      <div className={`${GRID_CLASS} border-b border-magy-border`} style={gridColumns(days.length)}>
        <div />
        {days.map((date) => {
          const key = toDateString(date);
          const isToday = key === today;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onCreate(date)}
              className={`flex flex-col items-center py-2 cursor-pointer border-l border-magy-border/60 ${
                isToday ? 'bg-magy-lime-primary/10' : 'hover:bg-magy-surface-hover/50'
              }`}
            >
              <span className="text-[0.6875rem] uppercase text-magy-muted">{t(WEEKDAY_KEYS[dayIndexOf(date)])}</span>
              <span className={`text-sm font-bold ${isToday ? 'text-magy-lime-text' : 'text-magy-text'}`}>
                {date.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hour grid */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={GRID_CLASS} style={gridColumns(days.length)}>
          {/* Hour labels (stacked column, aligned with the day grid) */}
          <div className="relative border-r border-magy-border/60" style={{ height: HOURS.length * HOUR_HEIGHT }}>
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="absolute right-0 pr-2 pt-1 text-[0.6875rem] text-magy-muted"
                style={{ top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT }}
              >
                {String(hour).padStart(2, '0')}:00
              </div>
            ))}
          </div>
          {days.map((date) => {
            const key = toDateString(date);
            const dayTasks = (tasksByDate.get(key) ?? []).filter((task) => task.scheduledTime);
            return (
              <div
                key={key}
                className="relative border-l border-magy-border/60 overflow-hidden"
                style={{ height: HOURS.length * HOUR_HEIGHT }}
              >
                {/* Per-hour drop zones; the drop minute snaps to :00 / :30 */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    onDragOver={allowDrop}
                    onDrop={(e) => onMinuteDrop(e, date, hour)}
                    className="absolute left-0 right-0 border-b border-magy-border/60 hover:bg-magy-surface-hover/40"
                    style={{ top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  />
                ))}
                {dayTasks.flatMap((task) => {
                  const chains =
                    task.timeBlocks && task.timeBlocks.length > 0
                      ? blockChains(task.timeBlocks)
                      : task.scheduledTime
                        ? blockChains([{ start: task.scheduledTime, minutes: task.estimatedMinutes ?? 60 }])
                        : [];
                  return chains.map((chain, index) => {
                    const start = (parseTime(chain.start) ?? 0) * HOUR_HEIGHT;
                    const pxPerMin = HOUR_HEIGHT / 60;
                    const height = Math.min(Math.max(chain.minutes * pxPerMin, MIN_BLOCK_HEIGHT), HOURS.length * HOUR_HEIGHT - start);
                    return (
                      <div key={`${task.id}:${index}`} className="absolute left-1 right-1" style={{ top: start, height }}>
                        <TaskChip
                          block
                          task={{ ...task, scheduledTime: chain.start, estimatedMinutes: chain.workMinutes }}
                          colorHex={taskColorHex(task, projectsById)}
                          onDragStart={(e) => onDragStart(e, task.id, chain.start)}
                          onEdit={onEdit}
                        />
                        {chain.breaks.map((pause) => (
                          <span
                            key={pause.offset}
                            className="pointer-events-none absolute inset-x-0 border-y border-dashed border-magy-border bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.08)_4px_8px)]"
                            style={{ top: `${(pause.offset / chain.minutes) * 100}%`, height: `${(pause.minutes / chain.minutes) * 100}%` }}
                          />
                        ))}
                      </div>
                    );
                  });
                })}
                {(slotLayer?.byDate.get(key) ?? []).map((slot) => {
                  const top = (parseTime(slot.start) ?? 0) * HOUR_HEIGHT;
                  const height = Math.min(Math.max((slot.minutes * HOUR_HEIGHT) / 60, MIN_BLOCK_HEIGHT), HOURS.length * HOUR_HEIGHT - top);
                  return (
                    <div key={slot.id} className="absolute left-1 right-1" style={{ top, height }}>
                      <SlotChip
                        slot={slot}
                        title={slotLayer?.titleOf(slot) ?? ''}
                        colorHex={slotLayer?.colorOf(slot) ?? ''}
                        onDragStart={(event) => slotLayer?.onDragStart(event, slot)}
                        onEdit={() => slotLayer?.onEdit(slot)}
                        isPreview={slotLayer?.isPreview?.(slot)}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Unscheduled-time tasks (no scheduledTime) pinned under each day */}
      <div className={`${GRID_CLASS} border-t border-magy-border p-1 sm:p-2 gap-1`} style={gridColumns(days.length)}>
        <div className="text-[0.625rem] sm:text-[0.6875rem] text-magy-muted pr-1 sm:pr-2 pt-1 text-right leading-tight">{t('calendar.noTime')}</div>
        {days.map((date) => {
          const key = toDateString(date);
          const dayTasks = (tasksByDate.get(key) ?? []).filter((task) => !task.scheduledTime);
          return (
            <div key={key} className="flex flex-col gap-0.5 border-l border-magy-border/60 pl-0.5 sm:pl-1 min-w-0">
              <TaskChipList
                tasks={dayTasks}
                projectsById={projectsById}
                onDragStart={onDragStart}
                onEdit={onEdit}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// #endregion
