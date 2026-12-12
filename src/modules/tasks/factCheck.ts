import { minutesFromClock, timeBlockEnd } from './utils';
import { todayDateString } from './dateUtils';
import { BlockFactStatus } from './types';
import type { BlockFact, FactCheckRow, PendingBlockCheck, Task, TimeBlock } from './types';

const MINUTES_PER_DAY = 24 * 60;

const wrapDay = (minutes: number): number => ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;

export const rowFromBlock = (block: TimeBlock): FactCheckRow => ({
  id: block.id,
  start: block.start,
  end: timeBlockEnd(block),
});

export const rowMinutes = (row: FactCheckRow): number => {
  const start = minutesFromClock(row.start);
  const end = minutesFromClock(row.end);
  return start === null || end === null ? 0 : wrapDay(end - start);
};

export const factFromRow = (row: FactCheckRow, planned: TimeBlock): BlockFact => {
  const minutes = rowMinutes(row);
  const isUnchanged = row.start === planned.start && minutes === planned.minutes;
  return { status: isUnchanged ? BlockFactStatus.AsPlanned : BlockFactStatus.Changed, start: row.start, minutes };
};

export const factAsPlanned = (block: TimeBlock): BlockFact => ({
  status: BlockFactStatus.AsPlanned,
  start: block.start,
  minutes: block.minutes,
});

export const factWithoutTime = (block: TimeBlock, status: BlockFactStatus): BlockFact => ({
  status,
  start: block.start,
  minutes: 0,
});

const hasEnded = (block: TimeBlock, nowMinutes: number): boolean =>
  (minutesFromClock(block.start) ?? 0) + block.minutes <= nowMinutes;

const isCheckable = (task: Task, today: string): boolean =>
  task.dueDate === today && !task.isArchived && !task.skipped;

const uncheckedBlocks = (task: Task): TimeBlock[] =>
  (task.timeBlocks ?? []).filter((block) => block.minutes > 0 && !block.isBreak && !task.blockFacts?.[block.id]);

export const pendingBlockChecks = (
  tasks: Task[],
  nowMinutes: number,
  forceTaskIds: ReadonlySet<string>,
  today: string = todayDateString()
): PendingBlockCheck[] =>
  tasks
    .filter((task) => isCheckable(task, today))
    .flatMap((task) =>
      uncheckedBlocks(task)
        .filter((block) => forceTaskIds.has(task.id) || hasEnded(block, nowMinutes))
        .map((block) => ({ task, block }))
    )
    .sort((a, b) => (minutesFromClock(a.block.start) ?? 0) - (minutesFromClock(b.block.start) ?? 0));

export const justCompletedTaskIds = (previous: Task[], next: Task[]): string[] => {
  const wasCompleted = new Map(previous.map((task) => [task.id, task.isCompleted]));
  const completed = next.filter((task) => task.isCompleted && wasCompleted.get(task.id) === false);
  return completed.length === 1 ? [completed[0].id] : [];
};

export const nowInMinutes = (date: Date = new Date()): number => date.getHours() * 60 + date.getMinutes();
