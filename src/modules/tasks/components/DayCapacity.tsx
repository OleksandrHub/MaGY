import React, { useMemo } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { WEEKDAY_KEYS } from '@/modules/settings/types';
import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { minutesFromClock, timeBlockEnd, timeBlocksOverlap, totalBlockMinutes } from '../utils';
import { todayDateString } from '../dateUtils';
import type { PlannedBlock } from '../types';
import { useCustomization } from '@/hooks/useCustomization';
import { TASKS_CUSTOMIZATION } from '../customization';
import { longStretches } from '../planHints';

const MINUTES_PER_HOUR = 60;

// #region Component

export const DayCapacity: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const { values } = useCustomization(TASKS_CUSTOMIZATION);

  const today = todayDateString();

  const { rows, total, unassigned, overlaps } = useMemo(() => {
    const todays = tasks.filter(
      (task) => task.dueDate === today && !task.isArchived && !task.skipped
    );
    const rows: PlannedBlock[] = [];
    let unassigned = 0;
    for (const task of todays) {
      const blocks = (task.timeBlocks ?? []).filter((block) => block.start && block.minutes > 0);
      if (blocks.length === 0) {
        if (!task.isRest) unassigned += task.estimatedMinutes ?? 0;
        continue;
      }
      for (const block of blocks) {
        rows.push({
          taskId: task.id,
          isRest: !!task.isRest || !!block.isBreak,
          isBreak: !!block.isBreak,
          title: task.title,
          blockId: block.id,
          start: block.start,
          end: timeBlockEnd(block),
          minutes: block.minutes,
        });
      }
    }
    rows.sort(
      (a, b) => (minutesFromClock(a.start) ?? 0) - (minutesFromClock(b.start) ?? 0)
    );
    const overlaps: string[] = [];
    for (let i = 0; i < rows.length; i += 1) {
      for (let j = i + 1; j < rows.length; j += 1) {
        if (timeBlocksOverlap(rows[i], rows[j])) {
          overlaps.push(`${rows[i].title} × ${rows[j].title}`);
        }
      }
    }
    return { rows, total: totalBlockMinutes(rows), unassigned, overlaps };
  }, [tasks, today]);

  const todayWeekday = WEEKDAY_KEYS[(new Date().getDay() + 6) % 7];
  const workRows = rows.filter((row) => !row.isRest);
  const workMinutes = totalBlockMinutes(workRows) + unassigned;
  const stretches = values.planHints ? longStretches(workRows, values.maxStretchHours * MINUTES_PER_HOUR) : [];
  const capacityMinutes = values.dayCapacityHours * MINUTES_PER_HOUR;
  const isOverloaded = values.planHints && workMinutes > capacityMinutes;

  return (
    <div className="mb-4 p-4 bg-magy-surface border border-magy-border rounded-xl">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <span className="text-sm font-bold text-magy-text">
          {t('budget.title')}
          <span className="ml-2 text-xs font-normal text-magy-muted">
            {t('budget.day', { day: t(`weekday.${todayWeekday}`) })}
          </span>
        </span>
        {(total > 0 || unassigned > 0) && (
          <span className="text-xs font-bold text-magy-teal-text tabular-nums">
            {t('budget.planned', { time: formatDuration(total + unassigned) })}
          </span>
        )}
      </div>

      {rows.length === 0 && unassigned === 0 ? (
        <p className="text-xs text-magy-muted">{t('budget.empty')}</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {rows.map((row) => (
            <div
              key={row.blockId}
              className="flex items-center gap-2 text-xs min-w-0"
            >
              <span className="tabular-nums font-bold text-magy-text shrink-0">
                {row.start}–{row.end}
              </span>
              <span className={`flex-1 truncate ${row.isBreak ? 'text-magy-muted italic' : 'text-magy-text'}`}>
                {row.isBreak ? t('blocks.breakOf', { title: row.title }) : row.title}
              </span>
              <span className="tabular-nums text-magy-muted shrink-0">
                {formatDuration(row.minutes)}
              </span>
            </div>
          ))}
        </div>
      )}

      {overlaps.length > 0 && (
        <p className="mt-3 text-xs text-magy-error-text font-bold">
          ⚠️ {t('budget.overlap', { pairs: overlaps.slice(0, 3).join('; ') })}
        </p>
      )}

      {stretches.map((stretch) => (
        <p key={stretch.start} className="mt-3 text-xs text-magy-warning-text">
          {t('tasks.hint.longStretch', {
            range: `${stretch.start}–${stretch.end}`,
            time: formatDuration(stretch.minutes),
          })}
        </p>
      ))}

      {isOverloaded && (
        <p className="mt-3 text-xs text-magy-warning-text">
          {t('tasks.hint.overloaded', {
            planned: formatDuration(workMinutes),
            capacity: formatDuration(capacityMinutes),
          })}
        </p>
      )}

      {unassigned > 0 && (
        <p className="mt-3 text-xs text-magy-muted">
          {t('budget.unassigned', { time: formatDuration(unassigned) })}
        </p>
      )}
    </div>
  );
};

// #endregion
