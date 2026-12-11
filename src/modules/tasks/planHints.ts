import { clockFromMinutes, minutesFromClock } from './utils';
import type { PlannedBlock, WorkStretch } from './types';

const ALLOWED_GAP_MINUTES = 15;

export const workStretches = (rows: PlannedBlock[]): WorkStretch[] => {
  const spans = rows
    .map((row) => {
      const start = minutesFromClock(row.start) ?? 0;
      return { start, end: start + row.minutes };
    })
    .sort((a, b) => a.start - b.start);

  const merged = spans.reduce<{ start: number; end: number }[]>((runs, span) => {
    const last = runs.at(-1);
    if (last && span.start - last.end <= ALLOWED_GAP_MINUTES) {
      return [...runs.slice(0, -1), { start: last.start, end: Math.max(last.end, span.end) }];
    }
    return [...runs, span];
  }, []);

  return merged.map((run) => ({
    start: clockFromMinutes(run.start),
    end: clockFromMinutes(run.end),
    minutes: run.end - run.start,
  }));
};

export const longStretches = (rows: PlannedBlock[], maxMinutes: number): WorkStretch[] =>
  workStretches(rows).filter((stretch) => stretch.minutes > maxMinutes);
