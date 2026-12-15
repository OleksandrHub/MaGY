import { toDateString } from './dateUtils';
import type { Task, TodayBoardData, TodayEntry } from './types';
import { collapseHabitSeries, minutesFromClock, timeBlockEnd, totalBlockMinutes, workSegments } from './utils';

const startOf = (entry: TodayEntry) => (entry.start ? (minutesFromClock(entry.start) ?? 0) : Number.MAX_SAFE_INTEGER);

const byStart = (a: TodayEntry, b: TodayEntry) => startOf(a) - startOf(b);

const entryOf = (task: Task, now: number): TodayEntry => {
  const blocks = workSegments((task.timeBlocks ?? []).filter((block) => block.start && block.minutes > 0)).sort((a, b) =>
    a.start.localeCompare(b.start)
  );
  const block = blocks.find((item) => (minutesFromClock(item.start) ?? 0) + item.minutes > now) ?? blocks.at(-1);
  if (!block) return { task, minutes: task.estimatedMinutes ?? 0 };
  return {
    task,
    start: block.start,
    end: timeBlockEnd(block),
    ranges: blocks.map((item) => `${item.start}–${timeBlockEnd(item)}`),
    totalMinutes: totalBlockMinutes(blocks),
    minutes: block.minutes,
  };
};

const isRunning = (entry: TodayEntry, now: number) => startOf(entry) <= now && now < startOf(entry) + entry.minutes;

const isDoneToday = (task: Task, today: string) => {
  if (!task.isCompleted) return false;
  if (task.type === 'HABIT' || !task.completedAt) return task.dueDate === today;
  return toDateString(new Date(task.completedAt)) === today;
};

export const todayBoardOf = (tasks: readonly Task[], today: string, now: number): TodayBoardData => {
  const live = tasks.filter((task) => !task.isArchived && !task.skipped);
  const open = live
    .filter((task) => !task.isCompleted && task.dueDate === today)
    .map((task) => entryOf(task, now))
    .sort(byStart);
  const current = open.find((entry) => isRunning(entry, now));
  return {
    current,
    upcoming: open.filter((entry) => entry !== current),
    done: live
      .filter((task) => isDoneToday(task, today))
      .map((task) => entryOf(task, 0))
      .sort(byStart),
    overdue: collapseHabitSeries(
      live.filter((task) => !task.isCompleted && task.dueDate !== undefined && task.dueDate < today)
    ),
  };
};
