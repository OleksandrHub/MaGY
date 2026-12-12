import type React from 'react';
import { addDays, currentLocale, toDateString } from '../tasks/dateUtils';

// Weekday columns: Monday-first (1 = Monday ... 7 = Sunday).
export const WEEKDAY_KEYS = ['weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat', 'weekday.sun'];

// Hour labels shown in the week/day time grids (00:00–23:00).
export const HOURS = Array.from({ length: 24 }, (_, i) => i);

// First day of the month containing `date`.
export const monthStart = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

// Monday-based index: 0 = Monday ... 6 = Sunday.
const mondayIndex = (date: Date): number => (date.getDay() + 6) % 7;

// The 42 cells of the calendar grid (6 rows × 7 columns, Monday-first),
// starting from the Monday on or before the 1st of the month.
export const monthCells = (month: Date): Date[] => {
  const start = monthStart(month);
  const gridStart = addDays(start, -mondayIndex(start));
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
};

// True when two dates fall on the same calendar day.
export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Monday-based index of the day (0 = Monday ... 6 = Sunday).
export const dayIndexOf = (date: Date): number => mondayIndex(date);

// The 7 days (Mon–Sun) of the week containing `date`.
export const weekDays = (date: Date): Date[] => {
  const start = addDays(date, -mondayIndex(date));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

// Moves `date` by `months` keeping the day of month clamped to the target month.
export const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const day = Math.min(date.getDate(), new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate());
  result.setDate(day);
  return result;
};

// Formats "Aug 2026" per the UI language.
export const formatMonthLabel = (date: Date): string =>
  date.toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' });

// YYYY-MM-DD for a given cell; used as a stable DnD target key.
export const cellKey = (date: Date): string => toDateString(date);

// Shared drag-over handler for calendar drop zones: allows the drop and
// hints the cursor that the element is a valid move target.
export const allowDrop = (e: React.DragEvent): void => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
};

// Parses a "HH:mm" slot or returns undefined for empty input.
export const parseTime = (value?: string): number | undefined => {
  if (!value) return undefined;
  const [h, m] = value.split(':').map(Number);
  return Number.isFinite(h) ? h + (Number.isFinite(m) ? m / 60 : 0) : undefined;
};

// Renders a Date in "dd.mm" form for compact day labels.
export const formatDayLabel = (date: Date): string =>
  `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;

export interface BlockChain {
  start: string;
  minutes: number;
  workMinutes: number;
  breaks: { offset: number; minutes: number }[];
}

const clockToMinutes = (clock: string): number => {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
};

export const blockChains = (blocks: { start: string; minutes: number; isBreak?: boolean }[]): BlockChain[] => {
  const ordered = [...blocks].filter((block) => block.start && block.minutes > 0).sort((a, b) => clockToMinutes(a.start) - clockToMinutes(b.start));
  const chains: BlockChain[] = [];
  for (const block of ordered) {
    const from = clockToMinutes(block.start);
    const last = chains.at(-1);
    const joins = last && clockToMinutes(last.start) + last.minutes === from && (block.isBreak || last.breaks.length > 0 || ordered.some((item) => item.isBreak));
    const chain = joins ? last : { start: block.start, minutes: 0, workMinutes: 0, breaks: [] };
    if (block.isBreak) chain.breaks.push({ offset: from - clockToMinutes(chain.start), minutes: block.minutes });
    else chain.workMinutes += block.minutes;
    chain.minutes = from - clockToMinutes(chain.start) + block.minutes;
    if (!joins) chains.push(chain);
  }
  return chains;
};
