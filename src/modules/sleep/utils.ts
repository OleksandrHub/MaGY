import { minutesFromClock } from '@/modules/tasks/utils';
import { addDays, parseDateString, toDateString } from '@/modules/tasks/dateUtils';
import {
  BAR_SCALE_OF_NORM,
  TIMELINE_SPAN_MINUTES,
  TIMELINE_START_MINUTES,
  GOOD_SLEEP_TOLERANCE_MINUTES,
  MINUTES_PER_DAY,
  NIGHT_ORIGIN_MINUTES,
  POOR_SLEEP_THRESHOLD_MINUTES,
  SleepTone,
} from './types';
import type {
  SleepAwakening,
  SleepLog,
  SleepNightSummary,
  SleepNorm,
  SleepSegment,
  SleepSegmentDraft,
  SleepWeekRow,
  SleepWeekSummary,
  TimelineSpan,
} from './types';

const wrapDay = (minutes: number): number =>
  ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;

const clockOrZero = (clock: string): number => minutesFromClock(clock) ?? 0;

const nightOffset = (clock: string): number => wrapDay(clockOrZero(clock) - NIGHT_ORIGIN_MINUTES);

const average = (values: number[]): number =>
  Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

export const segmentMinutes = (segment: SleepSegmentDraft): number => {
  const start = minutesFromClock(segment.start);
  const end = minutesFromClock(segment.end);
  if (start === null || end === null) return 0;
  return wrapDay(end - start);
};

export const totalSleepMinutes = (segments: SleepSegmentDraft[]): number =>
  segments.reduce((sum, segment) => sum + segmentMinutes(segment), 0);

export const sortByNight = <Segment extends SleepSegmentDraft>(segments: Segment[]): Segment[] =>
  [...segments].sort((a, b) => nightOffset(a.start) - nightOffset(b.start));

export const segmentsOverlap = (a: SleepSegmentDraft, b: SleepSegmentDraft): boolean => {
  const aStart = minutesFromClock(a.start);
  const bStart = minutesFromClock(b.start);
  if (aStart === null || bStart === null) return false;
  return wrapDay(bStart - aStart) < segmentMinutes(a) || wrapDay(aStart - bStart) < segmentMinutes(b);
};

export const canAddSegment = (existing: SleepSegmentDraft[], candidate: SleepSegmentDraft): boolean =>
  segmentMinutes(candidate) > 0 && existing.every((segment) => !segmentsOverlap(segment, candidate));

export const awakeGapsMinutes = (segments: SleepSegmentDraft[]): number[] => {
  const ordered = sortByNight(segments);
  return ordered
    .slice(1)
    .map((segment, index) => wrapDay(clockOrZero(segment.start) - clockOrZero(ordered[index].end)));
};

export const toneOfDeviation = (deviationMinutes: number): SleepTone => {
  if (deviationMinutes >= -GOOD_SLEEP_TOLERANCE_MINUTES) return SleepTone.Good;
  if (deviationMinutes >= -POOR_SLEEP_THRESHOLD_MINUTES) return SleepTone.Slight;
  return SleepTone.Poor;
};

export const summarizeNight = (segments: SleepSegmentDraft[], norm: SleepNorm): SleepNightSummary => {
  const actualMinutes = totalSleepMinutes(segments);
  const normMinutes = segmentMinutes(norm);
  const deviationMinutes = actualMinutes - normMinutes;
  const gaps = awakeGapsMinutes(segments);
  return {
    actualMinutes,
    normMinutes,
    deviationMinutes,
    awakenings: gaps.length,
    awakeMinutes: gaps.reduce((sum, gap) => sum + gap, 0),
    tone: toneOfDeviation(deviationMinutes),
  };
};

export const recentDates = (endDate: string, days: number): string[] =>
  Array.from({ length: days }, (_, index) =>
    toDateString(addDays(parseDateString(endDate), -index))
  );

export const weekRows = (log: SleepLog, dates: string[], norm: SleepNorm): SleepWeekRow[] =>
  dates.map((date) => {
    const segments = log[date] ?? [];
    return { date, summary: segments.length > 0 ? summarizeNight(segments, norm) : null };
  });

export const summarizeWeek = (rows: SleepWeekRow[]): SleepWeekSummary | null => {
  const nights = rows.flatMap((row) => (row.summary ? [row.summary] : []));
  if (nights.length === 0) return null;
  const averageDeviationMinutes = average(nights.map((night) => night.deviationMinutes));
  return {
    loggedDays: nights.length,
    averageActualMinutes: average(nights.map((night) => night.actualMinutes)),
    averageDeviationMinutes,
    tone: toneOfDeviation(averageDeviationMinutes),
  };
};

export const isWithinHours = (hour: number, startHour: number, endHour: number): boolean =>
  startHour <= endHour ? hour >= startHour && hour < endHour : hour >= startHour || hour < endHour;

export const barShare = (actualMinutes: number, normMinutes: number): number =>
  normMinutes > 0 ? Math.min(1, actualMinutes / (normMinutes * BAR_SCALE_OF_NORM)) : 0;

export const averageLoggedMinutes = (log: SleepLog, dates: string[]): number | null => {
  const nights = dates.flatMap((date) => (log[date]?.length ? [totalSleepMinutes(log[date])] : []));
  return nights.length > 0 ? average(nights) : null;
};

export const awakeningsOf = (segments: SleepSegmentDraft[]): SleepAwakening[] => {
  const ordered = sortByNight(segments);
  return ordered.slice(1).map((segment, index) => ({ from: ordered[index].end, to: segment.start }));
};

const isValidNight = (segments: SleepSegmentDraft[]): boolean =>
  segments.every((segment, index) =>
    segmentMinutes(segment) > 0 && segments.slice(index + 1).every((other) => !segmentsOverlap(segment, other))
  );

export const withBedtime = <Segment extends SleepSegmentDraft>(segments: Segment[], clock: string): Segment[] | null => {
  const [first, ...rest] = sortByNight(segments);
  if (!first) return null;
  const next = [{ ...first, start: clock }, ...rest];
  return isValidNight(next) ? next : null;
};

export const withWakeTime = <Segment extends SleepSegmentDraft>(segments: Segment[], clock: string): Segment[] | null => {
  const ordered = sortByNight(segments);
  const last = ordered.at(-1);
  if (!last) return null;
  const next = [...ordered.slice(0, -1), { ...last, end: clock }];
  return isValidNight(next) ? next : null;
};

const isStrictlyInside = (segment: SleepSegmentDraft, awakening: SleepAwakening): boolean => {
  const start = nightOffset(segment.start);
  const end = start + segmentMinutes(segment);
  const from = nightOffset(awakening.from);
  const to = nightOffset(awakening.to);
  return start < from && from < to && to < end;
};

export const splitByAwakening = (
  segments: SleepSegmentDraft[],
  awakening: SleepAwakening
): { index: number; before: SleepSegmentDraft; after: SleepSegmentDraft } | null => {
  const index = segments.findIndex((segment) => isStrictlyInside(segment, awakening));
  if (index === -1) return null;
  const segment = segments[index];
  return {
    index,
    before: { start: segment.start, end: awakening.from },
    after: { start: awakening.to, end: segment.end },
  };
};

export const timelineSpan = (segment: SleepSegmentDraft): TimelineSpan => {
  const offset = wrapDay(clockOrZero(segment.start) - TIMELINE_START_MINUTES);
  const left = Math.min(offset, TIMELINE_SPAN_MINUTES);
  const right = Math.min(offset + segmentMinutes(segment), TIMELINE_SPAN_MINUTES);
  return { left: left / TIMELINE_SPAN_MINUTES, width: Math.max(0, right - left) / TIMELINE_SPAN_MINUTES };
};

export const timelinePosition = (clock: string): number =>
  Math.min(wrapDay(clockOrZero(clock) - TIMELINE_START_MINUTES), TIMELINE_SPAN_MINUTES) / TIMELINE_SPAN_MINUTES;

export const withDay = (log: SleepLog, date: string, segments: SleepSegment[]): SleepLog => {
  const otherDays = Object.fromEntries(Object.entries(log).filter(([key]) => key !== date));
  return segments.length > 0 ? { ...otherDays, [date]: segments } : otherDays;
};
