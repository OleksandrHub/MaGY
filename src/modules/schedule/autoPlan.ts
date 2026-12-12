import { addDays, parseDateString, toDateString } from '@/modules/tasks/dateUtils';
import { clockFromMinutes, minutesFromClock } from '@/modules/tasks/utils';
import type { AutoPlanInput, AutoPlanResult, DayPattern, PlanCandidate, SlotBreak, SlotDraft, WeekCapacity } from './types';

const DAYS_PER_WEEK = 7;
const MINUTES_PER_DAY = 24 * 60;
const GRID_MINUTES = 15;
const BREATH_MINUTES = 15;

interface Interval {
  start: number;
  end: number;
  isWork: boolean;
  isSleep?: boolean;
  isBuffer?: boolean;
}

interface TimeRange {
  start: number;
  end: number;
}

interface PlacementShape {
  minutes: number;
  breaks: { offset: number; minutes: number }[];
  preferredStart?: number;
}

interface DayContext {
  busy: Interval[];
  window: TimeRange;
  isWork: boolean;
  limits: AutoPlanInput['limits'];
  dayPlannableMinutes: number;
  checkStretch: boolean;
  usesBuffer: boolean;
}

const roundToGrid = (minutes: number) => Math.max(GRID_MINUTES, Math.round(minutes / GRID_MINUTES) * GRID_MINUTES);

const clock = (value: string, fallback: number) => minutesFromClock(value) ?? fallback;

const sleepIntervals = (start: string, end: string): Interval[] => {
  const from = clock(start, 0);
  const to = clock(end, 0);
  if (from === to) return [];
  return from < to
    ? [{ start: from, end: to, isWork: false, isSleep: true }]
    : [
        { start: from, end: MINUTES_PER_DAY, isWork: false, isSleep: true },
        { start: 0, end: to, isWork: false, isSleep: true },
      ];
};

const awakeRange = (sleep: AutoPlanInput['sleep']): TimeRange => {
  const wake = clock(sleep.end, 7 * 60);
  const bed = clock(sleep.start, 22 * 60);
  return { start: wake, end: bed > wake ? bed : MINUTES_PER_DAY };
};

const overlaps = (a: TimeRange, b: TimeRange) => a.start < b.end && b.start < a.end;

const sumMinutes = (intervals: Interval[]) => intervals.reduce((sum, item) => sum + item.end - item.start, 0);

const workMinutesOf = (busy: Interval[]) => sumMinutes(busy.filter((item) => item.isWork && !item.isBuffer));

const plannedMinutesOf = (busy: Interval[]) => sumMinutes(busy.filter((item) => !item.isSleep && !item.isBuffer));

export const intervalsOfSpan = (
  start: number,
  minutes: number,
  breaks: PlacementShape['breaks'],
  isWork: boolean
): Interval[] => {
  const intervals: Interval[] = [];
  let cursor = 0;
  for (const pause of [...breaks].sort((a, b) => a.offset - b.offset)) {
    if (pause.offset > cursor) intervals.push({ start: start + cursor, end: start + pause.offset, isWork });
    intervals.push({ start: start + pause.offset, end: start + pause.offset + pause.minutes, isWork: false });
    cursor = pause.offset + pause.minutes;
  }
  if (cursor < minutes) intervals.push({ start: start + cursor, end: start + minutes, isWork });
  return intervals;
};

const longestWorkRun = (busy: Interval[], added: Interval[]): number => {
  const work = [...busy, ...added].filter((item) => item.isWork).sort((a, b) => a.start - b.start);
  let longest = 0;
  let runStart = -1;
  let runEnd = -1;
  for (const item of work) {
    if (runStart < 0 || item.start - runEnd > BREATH_MINUTES) {
      runStart = item.start;
      runEnd = item.end;
    } else {
      runEnd = Math.max(runEnd, item.end);
    }
    if (added.some((piece) => overlaps(piece, { start: runStart, end: runEnd }))) longest = Math.max(longest, runEnd - runStart);
  }
  return longest;
};

const fits = (context: DayContext, pieces: Interval[]): boolean => {
  const span = { start: pieces[0].start, end: pieces[pieces.length - 1].end };
  if (span.start < context.window.start || span.end > context.window.end) return false;
  if (pieces.some((piece) => context.busy.some((item) => overlaps(item, piece)))) return false;
  const addedWork = sumMinutes(pieces.filter((piece) => piece.isWork));
  if (context.isWork && !context.usesBuffer && workMinutesOf(context.busy) + addedWork > context.limits.dayCapacityMinutes) return false;
  if (!context.usesBuffer && plannedMinutesOf(context.busy) + sumMinutes(pieces) > context.dayPlannableMinutes) return false;
  if (context.checkStretch && longestWorkRun(context.busy, pieces) > context.limits.maxStretchMinutes) return false;
  return true;
};

const startsToTry = (window: TimeRange, minutes: number, preferred?: number): number[] => {
  const grid: number[] = [];
  for (let start = window.start; start + minutes <= window.end; start += GRID_MINUTES) grid.push(start);
  if (preferred === undefined) return grid;
  return [preferred, ...grid.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred))];
};

const placeShape = (context: DayContext, shape: PlacementShape): Interval[] | null => {
  for (const start of startsToTry(context.window, shape.minutes, shape.preferredStart)) {
    const pieces = intervalsOfSpan(start, shape.minutes, shape.breaks, context.isWork).map((piece) => ({
      ...piece,
      isBuffer: context.usesBuffer,
    }));
    if (fits(context, pieces)) return pieces;
  }
  return null;
};

const placeSplitting = (context: DayContext, minutes: number): Interval[][] | null => {
  const pieceCount = context.isWork ? Math.max(1, Math.ceil(minutes / context.limits.maxStretchMinutes)) : 1;
  const pieceMinutes = roundToGrid(minutes / pieceCount);
  const placed: Interval[][] = [];
  for (let index = 0; index < pieceCount; index += 1) {
    const pieces = placeShape(context, { minutes: pieceMinutes, breaks: [] });
    if (!pieces) {
      placed.flat().forEach((piece) => context.busy.splice(context.busy.indexOf(piece), 1));
      return null;
    }
    context.busy.push(...pieces);
    placed.push(pieces);
  }
  return placed;
};

const windowOf = (candidate: PlanCandidate, awake: TimeRange): TimeRange => {
  if (!candidate.allowedWindow) return awake;
  const start = clock(candidate.allowedWindow.start, awake.start);
  const end = clock(candidate.allowedWindow.end, awake.end);
  return end > start ? { start, end } : awake;
};

const breaksOfPieces = (pieces: Interval[]): SlotBreak[] =>
  pieces
    .filter((piece, index) => !piece.isWork && index > 0 && index < pieces.length - 1)
    .map((piece) => ({ start: clockFromMinutes(piece.start), minutes: piece.end - piece.start }));

const draftOf = (taskId: string, date: string, pieces: Interval[]): SlotDraft => {
  const breaks = breaksOfPieces(pieces);
  return {
    taskId,
    date,
    start: clockFromMinutes(pieces[0].start),
    minutes: pieces[pieces.length - 1].end - pieces[0].start,
    ...(breaks.length > 0 ? { breaks } : {}),
  };
};

const shapeOfPattern = (pattern: DayPattern): PlacementShape => ({
  minutes: pattern.span,
  breaks: pattern.breaks,
  preferredStart: pattern.start,
});

const slotEnd = (draft: SlotDraft) => clock(draft.start, 0) + draft.minutes;

export const mergeAdjacent = (drafts: SlotDraft[]): SlotDraft[] => {
  const ordered = [...drafts].sort(
    (a, b) => a.date.localeCompare(b.date) || a.taskId.localeCompare(b.taskId) || clock(a.start, 0) - clock(b.start, 0)
  );
  return ordered.reduce<SlotDraft[]>((merged, draft) => {
    const last = merged.at(-1);
    const canMerge =
      last && last.taskId === draft.taskId && last.date === draft.date && !last.breaks && !draft.breaks && slotEnd(last) === clock(draft.start, 0);
    if (!canMerge) return [...merged, draft];
    return [...merged.slice(0, -1), { ...last, minutes: last.minutes + draft.minutes }];
  }, []);
};

const requestedMinutesOf = (candidate: PlanCandidate) =>
  candidate.pattern ? candidate.pattern.span * Math.max(1, candidate.remainingTimes) : candidate.remainingMinutes;

const capacityOf = ({ candidates, fixedSlots, sleep, limits }: AutoPlanInput): WeekCapacity => {
  const awake = awakeRange(sleep);
  const awakeMinutes = (awake.end - awake.start) * DAYS_PER_WEEK;
  const requestedMinutes =
    candidates.filter((candidate) => !candidate.usesBuffer && !candidate.isFiller).reduce((sum, candidate) => sum + requestedMinutesOf(candidate), 0) +
    fixedSlots.filter((slot) => !slot.usesBuffer).reduce((sum, slot) => sum + slot.minutes, 0);
  return {
    awakeMinutes,
    bufferMinutes: limits.weeklyBufferMinutes,
    availableMinutes: Math.max(0, awakeMinutes - limits.weeklyBufferMinutes),
    requestedMinutes,
  };
};

const FILLER_MIN_MINUTES = 30;
const FILLER_MAX_MINUTES = 120;

interface FillGapsInput {
  fillers: PlanCandidate[];
  dates: string[];
  busyByDate: Map<string, Interval[]>;
  awake: TimeRange;
  limits: AutoPlanInput['limits'];
  dayPlannableMinutes: number;
  proposals: SlotDraft[];
}

const placeFillerOnDay = (context: DayContext, remaining: number): Interval[] | null => {
  for (let minutes = Math.min(remaining, FILLER_MAX_MINUTES); minutes >= FILLER_MIN_MINUTES; minutes -= GRID_MINUTES) {
    const pieces = placeShape(context, { minutes, breaks: [] });
    if (pieces) return pieces;
  }
  return null;
};

const fillGaps = ({ fillers, dates, busyByDate, awake, limits, dayPlannableMinutes, proposals }: FillGapsInput) => {
  const unfilled: AutoPlanResult['unfilled'] = [];
  for (const filler of [...fillers].sort((a, b) => b.importance - a.importance)) {
    let remaining = filler.remainingMinutes;
    let placedInPass = true;
    while (remaining >= FILLER_MIN_MINUTES && placedInPass) {
      placedInPass = false;
      const dayOrder = [...dates].sort((a, b) => plannedMinutesOf(busyByDate.get(a) ?? []) - plannedMinutesOf(busyByDate.get(b) ?? []));
      for (const date of dayOrder) {
        if (remaining < FILLER_MIN_MINUTES) break;
        const context: DayContext = {
          busy: busyByDate.get(date) ?? [],
          window: windowOf(filler, awake),
          isWork: !filler.isRest,
          limits,
          dayPlannableMinutes,
          checkStretch: true,
          usesBuffer: !!filler.usesBuffer,
        };
        const pieces = placeFillerOnDay(context, remaining);
        if (!pieces) continue;
        context.busy.push(...pieces);
        proposals.push(draftOf(filler.taskId, date, pieces));
        remaining -= sumMinutes(pieces);
        placedInPass = true;
      }
    }
    if (remaining >= FILLER_MIN_MINUTES) unfilled.push({ taskId: filler.taskId, minutes: remaining });
  }
  return unfilled;
};

export const autoPlan = (input: AutoPlanInput): AutoPlanResult => {
  const { weekStart, candidates, fixedSlots, sleep, limits } = input;
  const dates = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
    toDateString(addDays(parseDateString(weekStart), index))
  );
  const awake = awakeRange(sleep);
  const dayPlannableMinutes = awake.end - awake.start - limits.weeklyBufferMinutes / DAYS_PER_WEEK;
  const busyByDate = new Map<string, Interval[]>(dates.map((date) => [date, sleepIntervals(sleep.start, sleep.end)]));

  for (const slot of fixedSlots) {
    const start = clock(slot.start, 0);
    const breaks = (slot.breaks ?? []).map((pause) => ({ offset: clock(pause.start, start) - start, minutes: pause.minutes }));
    busyByDate
      .get(slot.date)
      ?.push(...intervalsOfSpan(start, slot.minutes, breaks, !slot.isRest).map((piece) => ({ ...piece, isBuffer: !!slot.usesBuffer })));
  }

  const proposals: SlotDraft[] = [];
  const unplaced: AutoPlanResult['unplaced'] = [];
  const isConstrained = (candidate: PlanCandidate) => !!candidate.allowedWindow || !!candidate.pattern;
  const ordered = candidates.filter((candidate) => !candidate.isFiller).sort(
    (a, b) =>
      b.importance - a.importance ||
      Number(isConstrained(b)) - Number(isConstrained(a)) ||
      b.remainingMinutes - a.remainingMinutes
  );

  for (const candidate of ordered) {
    const times = Math.max(1, candidate.remainingTimes);
    const window = windowOf(candidate, awake);
    const usedDates = new Set<string>();
    const chunk = candidate.pattern ? candidate.pattern.span : roundToGrid(candidate.remainingMinutes / times);
    let missingMinutes = 0;

    for (let index = 0; index < times; index += 1) {
      const dayOrder = [...dates].sort(
        (a, b) =>
          Number(usedDates.has(a)) - Number(usedDates.has(b)) ||
          workMinutesOf(busyByDate.get(a) ?? []) - workMinutesOf(busyByDate.get(b) ?? [])
      );
      const placed = dayOrder.some((date) => {
        const context: DayContext = {
          busy: busyByDate.get(date) ?? [],
          window,
          isWork: !candidate.isRest,
          limits,
          dayPlannableMinutes,
          checkStretch: !candidate.pattern,
          usesBuffer: !!candidate.usesBuffer,
        };
        if (candidate.pattern) {
          const pieces = placeShape(context, shapeOfPattern(candidate.pattern));
          if (!pieces) return false;
          context.busy.push(...pieces);
          proposals.push(draftOf(candidate.taskId, date, pieces));
        } else {
          const groups = placeSplitting(context, chunk);
          if (!groups) return false;
          groups.forEach((pieces) => proposals.push(draftOf(candidate.taskId, date, pieces)));
        }
        usedDates.add(date);
        return true;
      });
      if (!placed) missingMinutes += chunk;
    }

    if (missingMinutes > 0) unplaced.push({ taskId: candidate.taskId, minutes: missingMinutes });
  }

  const unfilled = fillGaps({
    fillers: candidates.filter((candidate) => candidate.isFiller),
    dates,
    busyByDate,
    awake,
    limits,
    dayPlannableMinutes,
    proposals,
  });

  return { proposals: mergeAdjacent(proposals), unplaced, unfilled, capacity: capacityOf(input) };
};
