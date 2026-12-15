import { todayDateString } from './dateUtils';
import { TaskFilter, TaskSort } from './types';
import { importanceOf } from './importance';
import type { Subtask, Task, TimeBlock } from './types';

// #region Internal helpers

const MINUTES_PER_HOUR = 60;

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

// #region Internal helpers

const compareDueDates = (a: Task, b: Task): number => {
  if (!a.dueDate && !b.dueDate) return 0;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate.localeCompare(b.dueDate);
};

// Cyrillic sorts correctly only through the locale collator, never charCode.
const compareTitles = (a: Task, b: Task): number =>
  a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });

// #endregion

// #region Public API

export const matchesFilter = (task: Task, filter: TaskFilter): boolean => {
  // The archive is a separate view: archived tasks appear nowhere else.
  if (filter === TaskFilter.Archived) return task.isArchived === true;
  if (task.isArchived) return false;
  // A skipped habit occurrence can no longer be completed, so it leaves every
  // active view — see docs/dev/habit-manual-extension.md.
  if (task.skipped && !task.isCompleted) return false;

  switch (filter) {
    case TaskFilter.Active:
      return !task.isCompleted;
    case TaskFilter.Completed:
      return task.isCompleted;
    case TaskFilter.TodayOverdue:
      return !task.isCompleted && task.dueDate !== undefined && task.dueDate <= todayDateString();
    case TaskFilter.Unscheduled:
      return !task.isCompleted && task.dueDate === undefined;
    case TaskFilter.All:
    default:
      return true;
  }
};

export const matchesQuery = (task: Task, query: string): boolean => {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  const titles = [task.title, ...task.subtasks.map((subtask) => subtask.title)];
  return titles.some((title) => title.toLocaleLowerCase().includes(needle));
};

const UNDATED_LAST = '9999-12-31';

export const collapseHabitSeries = (tasks: Task[]): Task[] => {
  const isOpen = (task: Task): boolean => !task.isCompleted && !task.skipped && !task.isArchived;
  const due = (task: Task): string => task.dueDate ?? '';
  const shown = new Map<string, Task>();
  for (const task of tasks) {
    if (!task.seriesId) continue;
    const best = shown.get(task.seriesId);
    if (!best) {
      shown.set(task.seriesId, task);
      continue;
    }
    const taskOpen = isOpen(task);
    const bestOpen = isOpen(best);
    const better =
      taskOpen !== bestOpen
        ? taskOpen
        : taskOpen
          ? (due(task) || UNDATED_LAST) < (due(best) || UNDATED_LAST)
          : due(task) > due(best);
    if (better) shown.set(task.seriesId, task);
  }
  return tasks.filter((task) => !task.seriesId || shown.get(task.seriesId)?.id === task.id);
};

// Sorts the task list. Completed tasks always sink to the bottom (in every
// filter and every sort), so the active work is always at the top; within
// each group the chosen comparator applies.
export const sortTasks = (tasks: Task[], sort: TaskSort): Task[] => {
  const comparator = (a: Task, b: Task): number => {
    switch (sort) {
      case TaskSort.Alphabetical:
        return compareTitles(a, b);
      case TaskSort.DueDate:
        return compareDueDates(a, b);
      case TaskSort.Priority: {
        const rankDiff = importanceOf(b) - importanceOf(a);
        if (rankDiff !== 0) return rankDiff;
        const dateDiff = compareDueDates(a, b);
        if (dateDiff !== 0) return dateDiff;
        return b.createdAt.localeCompare(a.createdAt);
      }
      case TaskSort.Created:
      default:
        // Stable sort keeps the insertion order (newest first) within groups.
        return 0;
    }
  };
  return [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return comparator(a, b);
  });
};

export const minutesFromClock = (clock: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(clock.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * MINUTES_PER_HOUR + minutes;
};

export const clockFromMinutes = (total: number): string => {
  const clamped = Math.max(0, Math.min(MINUTES_PER_DAY, total));
  const hours = Math.floor(clamped / MINUTES_PER_HOUR);
  const minutes = clamped % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export const timeBlockEnd = (block: TimeBlock): string =>
  clockFromMinutes((minutesFromClock(block.start) ?? 0) + Math.max(0, block.minutes));

export const totalBlockMinutes = (blocks: { minutes: number }[]): number =>
  blocks.reduce((sum, block) => sum + Math.max(0, block.minutes), 0);

export const earliestBlockStart = (blocks: TimeBlock[]): string | undefined => {
  const starts = blocks
    .map((block) => minutesFromClock(block.start))
    .filter((value): value is number => value !== null);
  if (starts.length === 0) return undefined;
  return clockFromMinutes(Math.min(...starts));
};

export const timeBlocksOverlap = (
  a: { start: string; minutes: number },
  b: { start: string; minutes: number }
): boolean => {
  const aStart = minutesFromClock(a.start);
  const bStart = minutesFromClock(b.start);
  if (aStart === null || bStart === null) return false;
  const aEnd = aStart + Math.max(0, a.minutes);
  const bEnd = bStart + Math.max(0, b.minutes);
  return aStart < bEnd && bStart < aEnd;
};

// A calendar drop lands the grabbed block exactly on the drop time: an empty
// plan gains one block (estimate or one hour), a filled plan shifts as a
// whole. The shift clamps to the day so blocks never spill past midnight.
export const moveBlocksToTime = (
  blocks: TimeBlock[],
  time: string,
  fallbackMinutes: number,
  anchorStart?: string
): TimeBlock[] => {
  const target = minutesFromClock(time);
  if (target === null) return blocks;
  if (blocks.length === 0) {
    return [{ id: crypto.randomUUID(), start: time, minutes: Math.max(0, fallbackMinutes) }];
  }
  const anchor = minutesFromClock(anchorStart ?? earliestBlockStart(blocks) ?? time) ?? target;
  let delta = target - anchor;
  const starts = blocks.map((block) => minutesFromClock(block.start) ?? 0);
  const ends = blocks.map((block, index) => starts[index] + Math.max(0, block.minutes));
  const minStart = Math.min(...starts);
  const maxEnd = Math.max(...ends);
  if (minStart + delta < 0) delta = -minStart;
  if (maxEnd + delta > MINUTES_PER_DAY) delta = MINUTES_PER_DAY - maxEnd;
  return blocks.map((block, index) => {
    const duration = Math.max(0, block.minutes);
    const start = Math.min(Math.max(0, starts[index] + delta), Math.max(0, MINUTES_PER_DAY - duration));
    return { ...block, start: clockFromMinutes(start) };
  });
};

// #endregion

// Keeps only time blocks that have a start and a positive length.
export const workBlocks = (blocks: TimeBlock[]): TimeBlock[] => blocks.filter((block) => !block.isBreak);

const breakSpansOf = (blocks: TimeBlock[]): { start: number; end: number }[] =>
  blocks
    .filter((block) => block.isBreak && block.minutes > 0)
    .flatMap((block) => {
      const start = minutesFromClock(block.start);
      return start === null ? [] : [{ start, end: start + block.minutes }];
    })
    .sort((a, b) => a.start - b.start);

export const workSegments = (blocks: TimeBlock[]): TimeBlock[] => {
  const pauses = breakSpansOf(blocks);
  return workBlocks(blocks).flatMap((block) => {
    const blockStart = minutesFromClock(block.start);
    if (blockStart === null || block.minutes <= 0) return [block];
    const blockEnd = blockStart + block.minutes;
    const pieces: { start: number; end: number }[] = [];
    let cursor = blockStart;
    for (const pause of pauses) {
      if (pause.end <= cursor || pause.start >= blockEnd) continue;
      if (pause.start > cursor) pieces.push({ start: cursor, end: pause.start });
      cursor = Math.max(cursor, pause.end);
    }
    if (cursor < blockEnd) pieces.push({ start: cursor, end: blockEnd });
    return pieces.map((piece, index) => ({
      ...block,
      id: pieces.length > 1 ? `${block.id}-${index}` : block.id,
      start: clockFromMinutes(piece.start),
      minutes: piece.end - piece.start,
    }));
  });
};

export const validTimeBlocks = (blocks: TimeBlock[] | undefined): TimeBlock[] | undefined =>
  blocks?.filter((block) => block.start && block.minutes > 0);

// Moves one subtask to `targetIndex` (clamped) and renumbers `order`.
// Returns the list untouched when the subtask is not found.
export const moveSubtaskTo = (
  subtasks: Subtask[],
  subtaskId: string,
  targetIndex: number
): Subtask[] => {
  const index = subtasks.findIndex((st) => st.id === subtaskId);
  if (index === -1) return subtasks;
  const reordered = [...subtasks];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(Math.max(0, Math.min(targetIndex, reordered.length)), 0, moved);
  return reordered.map((st, i) => ({ ...st, order: i + 1 }));
};
