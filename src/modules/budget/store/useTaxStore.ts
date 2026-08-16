import { create } from 'zustand';
import { toast } from 'sonner';
import type { QuarterStatus, TaxEntry } from '@/types';
import { db } from '@/lib/db';
import { useI18nStore } from '@/i18n/useI18nStore';
import { parseDateString, toDateString } from '@/modules/tasks/dateUtils';

export type { QuarterStatus };

/** Quarter of a date: 1 = Jan–Mar … 4 = Oct–Dec. */
export const quarterOf = (date: Date): 1 | 2 | 3 | 4 => Math.floor(date.getMonth() / 3) + 1 as 1 | 2 | 3 | 4;

/** Payment deadline: the 20th of the month following the quarter end. */
export const quarterDueDate = (quarter: 1 | 2 | 3 | 4, year: number): string => {
  const monthAfterQuarter = quarter * 3; // 3, 6, 9, 12
  const dueMonth = monthAfterQuarter % 12; // after Dec → Jan
  const dueYear = dueMonth === 0 ? year + 1 : year;
  return `${dueYear}-${String(dueMonth === 0 ? 1 : dueMonth + 1).padStart(2, '0')}-20`;
};

export interface TaxDraft {
  incomeAmount: number;
  /** Percentage tax (e.g. 5 for single tax) — calculated automatically. */
  taxPercentage?: number;
  /** Fixed amount (e.g. monthly ЄСВ). */
  fixedTaxAmount?: number;
  note?: string;
  date?: string;
}

interface TaxState {
  entries: TaxEntry[];
  init: () => Promise<void>;
  addEntry: (draft: TaxDraft) => void;
  deleteEntry: (id: string) => void;
  /** Marks the whole quarter as paid (closes the report). */
  markQuarterPaid: (quarter: 1 | 2 | 3 | 4, year: number) => void;
  /** Reopens a paid quarter (undo). */
  reopenQuarter: (quarter: 1 | 2 | 3 | 4, year: number) => void;
}

/**
 * Tax ledger (module 9, tax ledger): every income entry calculates its tax,
 * reports accumulate per quarter with a lifecycle ACCUMULATING → DUE → PAID.
 * The tax reserve for the current quarter feeds the budget module.
 */
export const useTaxStore = create<TaxState>((set, get) => ({
  entries: [],

  init: async () => {
    const entries = await db.taxEntries.toArray();
    set({ entries });
  },

  addEntry: (draft) => {
    const date = draft.date ?? new Date().toISOString();
    const dateObj = parseDateString(String(date).slice(0, 10));
    const percentageTax = draft.taxPercentage
      ? (draft.incomeAmount * draft.taxPercentage) / 100
      : 0;
    const entry: TaxEntry = {
      id: crypto.randomUUID(),
      userId: 'local',
      date,
      incomeAmount: draft.incomeAmount,
      taxPercentage: draft.taxPercentage,
      fixedTaxAmount: draft.fixedTaxAmount,
      calculatedTax: Math.round((percentageTax + (draft.fixedTaxAmount ?? 0)) * 100) / 100,
      note: draft.note,
      quarter: quarterOf(dateObj),
      year: dateObj.getFullYear(),
    };
    const entries = [entry, ...get().entries];
    set({ entries });
    void db.taxEntries.bulkPut(entries);
    toast.success(useI18nStore.getState().t('toast.taxEntryAdded'));
  },

  deleteEntry: (id) => {
    const entries = get().entries.filter((entry) => entry.id !== id);
    set({ entries });
    void db.taxEntries.delete(id);
    void db.taxEntries.bulkPut(entries);
    toast.success(useI18nStore.getState().t('toast.taxEntryDeleted'));
  },

  markQuarterPaid: (quarter, year) => {
    /** The report status is derived — mark all entries of that quarter paid. */
    const paidAt = new Date().toISOString();
    const entries = get().entries.map((entry) =>
      entry.quarter === quarter && entry.year === year
        ? { ...entry, paidAt: entry.paidAt ?? paidAt }
        : entry
    );
    set({ entries });
    void db.taxEntries.bulkPut(entries);
    toast.success(useI18nStore.getState().t('toast.quarterPaid'));
  },

  reopenQuarter: (quarter, year) => {
    const entries = get().entries.map((entry) =>
      entry.quarter === quarter && entry.year === year ? { ...entry, paidAt: undefined } : entry
    );
    set({ entries });
    void db.taxEntries.bulkPut(entries);
    toast.success(useI18nStore.getState().t('toast.quarterReopened'));
  },
}));

/** Aggregated report for one quarter, derived from its tax entries. */
export interface QuarterReport {
  quarter: 1 | 2 | 3 | 4;
  year: number;
  totalIncome: number;
  totalTaxDue: number;
  dueDate: string;
  /** A quarter is paid when ALL its entries are marked paid. */
  status: QuarterStatus;
  paidAt?: string;
}

/**
 * Builds the quarterly reports for the given year from raw entries.
 * A quarter with entries is ACCUMULATING (in progress), DUE when the deadline
 * has passed, or PAID when every entry carries paidAt.
 */
export const buildQuarterReports = (entries: TaxEntry[], year: number): QuarterReport[] => {
  const reports: QuarterReport[] = [];
  for (let q = 1 as const; q <= 4; q += 1) {
    const quarterEntries = entries.filter((entry) => entry.quarter === q && entry.year === year);
    if (quarterEntries.length === 0) continue;
    const totalIncome = quarterEntries.reduce((sum, e) => sum + e.incomeAmount, 0);
    const totalTaxDue = quarterEntries.reduce((sum, e) => sum + e.calculatedTax, 0);
    const allPaid = quarterEntries.every((e) => !!e.paidAt);
    const anyPaid = quarterEntries.some((e) => !!e.paidAt);
    const dueDate = quarterDueDate(q, year);
    reports.push({
      quarter: q,
      year,
      totalIncome,
      totalTaxDue,
      dueDate,
      status: allPaid ? 'PAID' : anyPaid ? 'ACCUMULATING' : dueDate < todayKey() ? 'DUE' : 'ACCUMULATING',
      paidAt: quarterEntries.find((e) => e.paidAt)?.paidAt,
    });
  }
  return reports;
};

const todayKey = (): string => toDateString(new Date());

/**
 * Tax reserve for the current quarter: the accumulated tax that should be kept
 * aside from «hot» money. Uses the quarter of today.
 */
export const currentTaxReserve = (entries: TaxEntry[], now = new Date()): number => {
  const quarter = quarterOf(now);
  const year = now.getFullYear();
  return entries
    .filter((entry) => entry.quarter === quarter && entry.year === year && !entry.paidAt)
    .reduce((sum, entry) => sum + entry.calculatedTax, 0);
};

/**
 * Upcoming tax deadline: the nearest unpaid quarter whose due date has not
 * passed yet (used by the calendar/dashboard reminders).
 */
export const nextTaxDeadline = (
  entries: TaxEntry[]
): { quarter: number; year: number; dueDate: string; amount: number } | null => {
  const now = new Date();
  const candidates: { quarter: number; year: number; dueDate: string; amount: number }[] = [];
  const years = [...new Set(entries.map((e) => e.year))];
  years.forEach((year) => {
    buildQuarterReports(entries, year).forEach((report) => {
      if (report.status === 'PAID') return;
      candidates.push({
        quarter: report.quarter,
        year: report.year,
        dueDate: report.dueDate,
        amount: report.totalTaxDue,
      });
    });
  });
  candidates.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const upcoming = candidates.find((c) => c.dueDate >= toDateString(now));
  return upcoming ?? null;
};
