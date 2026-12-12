import type { Task, TimeBlock } from '@/modules/tasks/types';
import { clockFromMinutes, earliestBlockStart, minutesFromClock } from '@/modules/tasks/utils';
import { buildOccurrence, pickTemplate } from '@/modules/tasks/habitSeries';
import { parseDateString } from '@/modules/tasks/dateUtils';
import type { Slot } from './types';
import { taskKeyOf } from './utils';

const DAYS_PER_WEEK = 7;

export interface TransferPlan {
  tasks: Task[];
  changed: Task[];
  updatedCount: number;
  createdCount: number;
  convertedTitles: string[];
  skipped: Slot[];
}

export const workBlocksOf = (slot: Slot): TimeBlock[] => {
  const start = minutesFromClock(slot.start) ?? 0;
  const end = start + slot.minutes;
  const pauses = (slot.breaks ?? [])
    .map((pause) => ({ start: minutesFromClock(pause.start) ?? start, end: (minutesFromClock(pause.start) ?? start) + pause.minutes }))
    .sort((a, b) => a.start - b.start);
  const blocks: TimeBlock[] = [];
  let cursor = start;
  for (const pause of [...pauses, { start: end, end }]) {
    if (pause.start > cursor) blocks.push({ id: crypto.randomUUID(), start: clockFromMinutes(cursor), minutes: pause.start - cursor });
    if (pause.end > pause.start && pause.start < end) {
      blocks.push({ id: crypto.randomUUID(), start: clockFromMinutes(pause.start), minutes: pause.end - pause.start, isBreak: true });
    }
    cursor = Math.max(cursor, pause.end);
  }
  return blocks;
};

const weekdayOf = (date: string) => ((parseDateString(date).getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK) + 1;

const withBlocks = (task: Task, dueDate: string, timeBlocks: TimeBlock[]): Task => ({
  ...task,
  dueDate,
  timeBlocks,
  scheduledTime: earliestBlockStart(timeBlocks),
});

const groupBy = <T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> => {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return groups;
};

export const planTransfer = (slots: Slot[], allTasks: Task[]): TransferPlan => {
  const tasksById = new Map(allTasks.map((task) => [task.id, task]));
  const replaced = new Map<string, Task>();
  const created: Task[] = [];
  const skipped: Slot[] = [];
  const convertedTitles: string[] = [];

  const known = slots.filter((slot) => {
    if (tasksById.has(slot.taskId)) return true;
    skipped.push(slot);
    return false;
  });

  for (const group of groupBy(known, (slot) => taskKeyOf(tasksById.get(slot.taskId) as Task)).values()) {
    const task = tasksById.get(group[0].taskId) as Task;
    const byDate = groupBy(group, (slot) => slot.date);
    const blocksOn = (date: string) => (byDate.get(date) ?? []).sort((a, b) => a.start.localeCompare(b.start)).flatMap(workBlocksOf);
    const dates = [...byDate.keys()].sort();

    if (task.seriesId) {
      const rows = allTasks.filter((row) => row.seriesId === task.seriesId);
      const template = pickTemplate(rows) ?? task;
      for (const date of dates) {
        const existing = rows.find((row) => row.dueDate === date && !row.skipped);
        if (existing?.isCompleted) {
          skipped.push(...(byDate.get(date) ?? []));
          continue;
        }
        if (existing) replaced.set(existing.id, withBlocks(existing, date, blocksOn(date)));
        else created.push(withBlocks(buildOccurrence(template, date, 0), date, blocksOn(date)));
      }
      continue;
    }

    if (task.isCompleted) {
      skipped.push(...group);
      continue;
    }

    if (dates.length === 1) {
      replaced.set(task.id, withBlocks(task, dates[0], blocksOn(dates[0])));
      continue;
    }

    const series: Task = {
      ...task,
      type: 'HABIT',
      status: undefined,
      seriesId: crypto.randomUUID(),
      habitRule: { formulaType: 'WEEKDAYS', selectedWeekdays: [...new Set(dates.map(weekdayOf))].sort() },
    };
    convertedTitles.push(task.title);
    replaced.set(task.id, withBlocks(series, dates[0], blocksOn(dates[0])));
    for (const date of dates.slice(1)) created.push(withBlocks(buildOccurrence(series, date, 0), date, blocksOn(date)));
  }

  const tasks = [...allTasks.map((task) => replaced.get(task.id) ?? task), ...created];
  return {
    tasks,
    changed: [...replaced.values(), ...created],
    updatedCount: replaced.size,
    createdCount: created.length,
    convertedTitles,
    skipped,
  };
};
