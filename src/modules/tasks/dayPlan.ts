import type { DayPlan, PlannedBlock, Task } from './types';
import { taskKeyOf } from '../schedule/utils';
import { minutesFromClock, timeBlockEnd, timeBlocksOverlap, totalBlockMinutes, workSegments } from './utils';

const startOf = (row: PlannedBlock) => minutesFromClock(row.start) ?? 0;

const byStart = (a: PlannedBlock, b: PlannedBlock) => startOf(a) - startOf(b);

const rowsOf = (task: Task, isRest: boolean): PlannedBlock[] => {
  const blocks = (task.timeBlocks ?? []).filter((block) => block.start && block.minutes > 0);
  return [...workSegments(blocks), ...blocks.filter((block) => block.isBreak)].map((block) => ({
    taskId: task.id,
    title: task.title,
    blockId: block.id,
    start: block.start,
    end: timeBlockEnd(block),
    minutes: block.minutes,
    isBreak: !!block.isBreak,
    isRest,
  }));
};

const gapsWithin = (rows: PlannedBlock[]): PlannedBlock[] => {
  const sorted = [...rows].sort(byStart);
  return sorted.slice(1).flatMap((row, index) => {
    const previous = sorted[index];
    const minutes = startOf(row) - (startOf(previous) + previous.minutes);
    if (minutes <= 0) return [];
    return [{ ...previous, blockId: `gap-${previous.blockId}`, start: previous.end, end: row.start, minutes, isBreak: true }];
  });
};

const overlapsOf = (rows: PlannedBlock[]): string[] =>
  rows.flatMap((row, index) =>
    rows
      .slice(index + 1)
      .filter((other) => timeBlocksOverlap(row, other))
      .map((other) => `${row.title} × ${other.title}`)
  );

export const dayPlanOf = (tasks: readonly Task[], date: string, restKeys: ReadonlySet<string> = new Set()): DayPlan => {
  const todays = tasks.filter((task) => task.dueDate === date && !task.isArchived && !task.skipped);
  const isRestTask = (task: Task) => !!task.isRest || restKeys.has(taskKeyOf(task));
  const perTask = todays.map((task) => ({ task, rows: rowsOf(task, isRestTask(task)) }));
  const rows = perTask.flatMap(({ rows: own }) => [...own, ...gapsWithin(own)]).sort(byStart);
  const workRows = rows.filter((row) => !row.isBreak && !row.isRest);
  const unassigned = perTask
    .filter(({ task, rows: own }) => !isRestTask(task) && own.every((row) => row.isBreak))
    .reduce((sum, { task }) => sum + (task.estimatedMinutes ?? 0), 0);
  return { rows, workRows, total: totalBlockMinutes(workRows), unassigned, overlaps: overlapsOf(workRows) };
};

export const currentAndNext = (rows: readonly PlannedBlock[], now: number) => ({
  current: rows.find((row) => startOf(row) <= now && now < startOf(row) + row.minutes),
  next: rows.find((row) => !row.isBreak && startOf(row) > now),
});
