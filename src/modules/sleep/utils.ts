import { minutesFromClock } from '@/modules/tasks/utils';
import { addDays, parseDateString, toDateString } from '@/modules/tasks/dateUtils';
import {
  BAR_SCALE_OF_NORM,
  GOOD_SLEEP_TOLERANCE_MINUTES,
  MINUTES_PER_DAY,
  NIGHT_ORIGIN_MINUTES,
  POOR_SLEEP_THRESHOLD_MINUTES,
  SleepTone,
} from './types';
import type {
  SleepLog,
  SleepNightSummary,
  SleepNorm,
  SleepSegment,
  SleepSegmentDraft,
  SleepWeekRow,
  SleepWeekSummary,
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

export const withDay = (log: SleepLog, date: string, segments: SleepSegment[]): SleepLog => {
  const otherDays = Object.fromEntries(Object.entries(log).filter(([key]) => key !== date));
  return segments.length > 0 ? { ...otherDays, [date]: segments } : otherDays;
};
