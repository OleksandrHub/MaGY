import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from 'sonner';
import type { QuarterStatus, TaxEntry, TaxPartKind, TaxPeriod } from '@/types';
import { db } from '@/lib/db';
import { useI18nStore } from '@/i18n/useI18nStore';
import { parseDateString, toDateString } from '@/modules/tasks/dateUtils';

export type { QuarterStatus, TaxPartKind, TaxPeriod };

// Quarter of a date: 1 = Jan–Mar … 4 = Oct–Dec.
export const quarterOf = (date: Date): 1 | 2 | 3 | 4 => Math.floor(date.getMonth() / 3) + 1 as 1 | 2 | 3 | 4;

// Payment deadline: the `dueDay` of the month following the quarter end.
export const quarterDueDate = (quarter: 1 | 2 | 3 | 4, year: number, dueDay = 20): string => {
  const monthAfterQuarter = quarter * 3; // 3, 6, 9, 12
  const dueMonth = monthAfterQuarter % 12; // after Dec → Jan
  const dueYear = dueMonth === 0 ? year + 1 : year;
  const month = dueMonth === 0 ? 1 : dueMonth + 1;
  const lastDay = new Date(dueYear, month, 0).getDate();
  return `${dueYear}-${String(month).padStart(2, '0')}-${String(Math.min(dueDay, lastDay)).padStart(2, '0')}`;
};

// Monthly deadline: the `dueDay` of the following month.
export const monthlyDueDate = (year: number, month: number, dueDay: number): string => {
  const due = new Date(year, month, 1); // month here is 0-based
  due.setMonth(due.getMonth() + 1);
  return `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(
    Math.min(dueDay, new Date(due.getFullYear(), due.getMonth() + 1, 0).getDate())
  ).padStart(2, '0')}`;
};

export interface TaxDraft {
  incomeAmount: number;
  // Percentage tax (e.g. 5 for single tax) — calculated automatically.
  taxPercentage?: number;
  // Fixed amount (e.g. monthly ЄСВ).
  fixedTaxAmount?: number;
  // Extra tax on the same income (e.g. military levy).
  customTaxAmount?: number;
  // How the custom tax is calculated: percent of income or flat amount.
  customTaxType?: 'PERCENT' | 'FIXED';
  note?: string;
  date?: string;
  // Payment period of this entry.
  period?: TaxPeriod;
}

// Tax system configuration — NOT every user is a sole proprietor (ФОП).
// Regular people can turn the ledger off entirely; businesses can set their
// own percentage, monthly contribution and payment period/day.
export interface TaxConfig {
  // Master switch: hides the tax ledger and stops the reserve calculation.
  enabled: boolean;
  // Default percentage rate (e.g. 5) prefilled in the entry modal.
  defaultPercentage: number;
  // Default monthly fixed contribution (e.g. ЄСВ) prefilled in the modal.
  monthlyFixed: number;
  // How often tax is paid: monthly or quarterly.
  period: TaxPeriod;
  // Day of the month the payment is due (used for monthly and quarterly periods).
  dueDay: number;
  // Which money pool the tax reserve is kept in and deducted from.
  reserveSource: 'HOT' | 'COLD';
}

export const DEFAULT_TAX_CONFIG: TaxConfig = {
  enabled: true,
  defaultPercentage: 5,
  monthlyFixed: 0,
  period: 'QUARTERLY',
  dueDay: 20,
  reserveSource: 'HOT',
};

interface TaxState {
  entries: TaxEntry[];
  config: TaxConfig;
  init: () => Promise<void>;
  setConfig: (config: TaxConfig) => void;
  addEntry: (draft: TaxDraft) => void;
  // Replaces an existing entry (recalculating quarter/year from its date).
  updateEntry: (id: string, draft: TaxDraft) => void;
  deleteEntry: (id: string) => void;
  // Marks the whole period (or one tax part of it) as paid.
  markQuarterPaid: (quarter: 1 | 2 | 3 | 4, year: number, part?: TaxPartKind) => void;
  // Marks a monthly period (or one tax part of it) as paid.
  markMonthPaid: (year: number, month: number, part?: TaxPartKind) => void;
  // Reopens a paid period (or one tax part of it) — undo.
  reopenQuarter: (quarter: 1 | 2 | 3 | 4, year: number, part?: TaxPartKind) => void;
  // Reopens a paid monthly period (or one tax part of it) — undo.
  reopenMonth: (year: number, month: number, part?: TaxPartKind) => void;
}

// Tax ledger (module 9, tax ledger): every income entry calculates its tax,
// reports accumulate per period (quarterly or monthly) with a lifecycle
// ACCUMULATING → DUE → PAID. The tax reserve for the active period feeds the
// budget module.
export const useTaxStore = create<TaxState>()(
  persist(
    (set, get) => ({
      entries: [],
      config: DEFAULT_TAX_CONFIG,

      init: async () => {
        const entries = await db.taxEntries.toArray();
        // Migrate older entries (pre-period) to QUARTERLY.
        const normalized = entries.map((entry) =>
          (entry as TaxEntry & { period?: TaxPeriod }).period ? entry : { ...entry, period: 'QUARTERLY' as TaxPeriod }
        );
        set({ entries: normalized });
        if (normalized.some((e, i) => e !== entries[i])) void db.taxEntries.bulkPut(normalized);
      },

      setConfig: (config) => set({ config }),

      addEntry: (draft) => {
        const date = draft.date ?? new Date().toISOString();
        const dateObj = parseDateString(String(date).slice(0, 10));
        const period = draft.period ?? get().config.period;
        const percentageTax = draft.taxPercentage
          ? (draft.incomeAmount * draft.taxPercentage) / 100
          : 0;
        const customTax =
          draft.customTaxType === 'PERCENT'
            ? (draft.incomeAmount * (draft.customTaxAmount ?? 0)) / 100
            : draft.customTaxAmount ?? 0;
        const entry: TaxEntry = {
          id: crypto.randomUUID(),
          userId: 'local',
          date,
          incomeAmount: draft.incomeAmount,
          taxPercentage: draft.taxPercentage,
          fixedTaxAmount: draft.fixedTaxAmount,
          customTaxAmount: draft.customTaxAmount,
          customTaxType: draft.customTaxType,
          calculatedTax:
            Math.round((percentageTax + (draft.fixedTaxAmount ?? 0) + customTax) * 100) / 100,
          note: draft.note,
          quarter: quarterOf(dateObj),
          year: dateObj.getFullYear(),
          period,
        };
        const entries = [entry, ...get().entries];
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.taxEntryAdded'));
      },

      updateEntry: (id, draft) => {
        const existing = get().entries.find((entry) => entry.id === id);
        if (!existing) return;
        const date = draft.date ?? existing.date;
        const dateObj = parseDateString(String(date).slice(0, 10));
        const period = draft.period ?? existing.period;
        const percentageTax = draft.taxPercentage
          ? (draft.incomeAmount * draft.taxPercentage) / 100
          : 0;
        const customTax =
          draft.customTaxType === 'PERCENT'
            ? (draft.incomeAmount * (draft.customTaxAmount ?? 0)) / 100
            : draft.customTaxAmount ?? 0;
        const updated: TaxEntry = {
          ...existing,
          date,
          incomeAmount: draft.incomeAmount,
          taxPercentage: draft.taxPercentage,
          fixedTaxAmount: draft.fixedTaxAmount,
          customTaxAmount: draft.customTaxAmount,
          customTaxType: draft.customTaxType,
          calculatedTax:
            Math.round((percentageTax + (draft.fixedTaxAmount ?? 0) + customTax) * 100) / 100,
          note: draft.note,
          quarter: quarterOf(dateObj),
          year: dateObj.getFullYear(),
          period,
        };
        const entries = get().entries.map((entry) => (entry.id === id ? updated : entry));
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.taxEntryUpdated'));
      },

      deleteEntry: (id) => {
        const removed = get().entries.find((entry) => entry.id === id);
        if (!removed) return;
        const entries = get().entries.filter((entry) => entry.id !== id);
        set({ entries });
        void db.taxEntries.delete(id);

        const t = useI18nStore.getState().t;
        toast.success(t('toast.taxEntryDeleted'), {
          action: {
            label: t('toast.undo'),
            onClick: () => {
              if (get().entries.some((entry) => entry.id === id)) return;
              const restored = [removed, ...get().entries];
              set({ entries: restored });
              void db.taxEntries.bulkPut(restored);
            },
          },
        });
      },

      markQuarterPaid: (quarter, year, part) => {
        const paidAt = new Date().toISOString();
        const entries = get().entries.map((entry) => {
          if (entry.period !== 'QUARTERLY' || entry.quarter !== quarter || entry.year !== year) return entry;
          if (part) {
            if (!taxBreakdown(entry).some((p) => p.kind === part)) return entry;
            return markPartPaid(entry, part, paidAt);
          }
          return {
            ...entry,
            paidAt: entry.paidAt ?? paidAt,
            paidPercentAt: entry.paidPercentAt ?? paidAt,
            paidFixedAt: entry.paidFixedAt ?? paidAt,
            paidCustomAt: entry.paidCustomAt ?? paidAt,
          };
        });
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.quarterPaid'));
      },

      markMonthPaid: (year, month, part) => {
        const paidAt = new Date().toISOString();
        const entries = get().entries.map((entry) => {
          const d = parseDateString(String(entry.date).slice(0, 10));
          if (entry.period !== 'MONTHLY' || d.getFullYear() !== year || d.getMonth() !== month) return entry;
          if (part) {
            if (!taxBreakdown(entry).some((p) => p.kind === part)) return entry;
            return markPartPaid(entry, part, paidAt);
          }
          return {
            ...entry,
            paidAt: entry.paidAt ?? paidAt,
            paidPercentAt: entry.paidPercentAt ?? paidAt,
            paidFixedAt: entry.paidFixedAt ?? paidAt,
            paidCustomAt: entry.paidCustomAt ?? paidAt,
          };
        });
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.quarterPaid'));
      },

      reopenQuarter: (quarter, year, part) => {
        const entries = get().entries.map((entry) => {
          if (entry.period !== 'QUARTERLY' || entry.quarter !== quarter || entry.year !== year) return entry;
          if (part) {
            if (!taxBreakdown(entry).some((p) => p.kind === part)) return entry;
            return clearPartPaid(entry, part);
          }
          return {
            ...entry,
            paidAt: undefined,
            paidPercentAt: undefined,
            paidFixedAt: undefined,
            paidCustomAt: undefined,
          };
        });
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.quarterReopened'));
      },

      reopenMonth: (year, month, part) => {
        const entries = get().entries.map((entry) => {
          const d = parseDateString(String(entry.date).slice(0, 10));
          if (entry.period !== 'MONTHLY' || d.getFullYear() !== year || d.getMonth() !== month) return entry;
          if (part) {
            if (!taxBreakdown(entry).some((p) => p.kind === part)) return entry;
            return clearPartPaid(entry, part);
          }
          return {
            ...entry,
            paidAt: undefined,
            paidPercentAt: undefined,
            paidFixedAt: undefined,
            paidCustomAt: undefined,
          };
        });
        set({ entries });
        void db.taxEntries.bulkPut(entries);
        toast.success(useI18nStore.getState().t('toast.quarterReopened'));
      },
    }),
    {
      name: 'magy-tax-storage',
      partialize: (state) => ({ config: state.config }),
    }
  )
);

// Timestamp when a given tax part (ЄП/ЄСВ/ВС) of an entry was paid; undefined = unpaid.
export const entryPartPaidAt = (entry: TaxEntry, kind: TaxPartKind): string | undefined =>
  kind === 'percent' ? entry.paidPercentAt : kind === 'fixed' ? entry.paidFixedAt : entry.paidCustomAt;

// True when every tax part present on the entry is paid (or none present).
export const entryFullyPaid = (entry: TaxEntry): boolean => {
  if (entry.paidAt) return true;
  return taxBreakdown(entry).every((part) => !!entryPartPaidAt(entry, part.kind));
};

// Amount of tax on this entry that is still unpaid (unpaid parts only).
export const entryUnpaidTax = (entry: TaxEntry): number => {
  if (entry.paidAt) return 0;
  return taxBreakdown(entry)
    .filter((part) => !entryPartPaidAt(entry, part.kind))
    .reduce((sum, part) => sum + part.amount, 0);
};

// Marks one tax part of an entry as paid; returns a new entry.
const markPartPaid = (entry: TaxEntry, kind: TaxPartKind, at: string): TaxEntry => {
  const updated = { ...entry };
  if (kind === 'percent') updated.paidPercentAt = updated.paidPercentAt ?? at;
  if (kind === 'fixed') updated.paidFixedAt = updated.paidFixedAt ?? at;
  if (kind === 'custom') updated.paidCustomAt = updated.paidCustomAt ?? at;
  if (entryFullyPaid(updated)) updated.paidAt = updated.paidAt ?? at;
  return updated;
};

// Clears the paid flag of one tax part; returns a new entry.
const clearPartPaid = (entry: TaxEntry, kind: TaxPartKind): TaxEntry => {
  const updated = { ...entry };
  if (kind === 'percent') delete updated.paidPercentAt;
  if (kind === 'fixed') delete updated.paidFixedAt;
  if (kind === 'custom') delete updated.paidCustomAt;
  if (!entryFullyPaid(updated)) delete updated.paidAt;
  return updated;
};

// One named part of a tax entry's total (percent, fixed contribution, custom).
export interface TaxPart {
  kind: 'percent' | 'fixed' | 'custom';
  // Raw value the user entered: percent number (percent kind) or flat amount.
  raw: number;
  // Calculated tax amount for this part (percent converted to money).
  amount: number;
  // True when this part is a percentage of income (for percent & custom kinds).
  isPercent: boolean;
}

// Splits a tax entry into its named parts so the UI can show every tax
// separately («5% = 90 · ЄСВ = 100 · 1.5% = 27»). Parts with zero/absent
// values are omitted.
export const taxBreakdown = (entry: {
  incomeAmount: number;
  taxPercentage?: number;
  fixedTaxAmount?: number;
  customTaxAmount?: number;
  customTaxType?: 'PERCENT' | 'FIXED';
}): TaxPart[] => {
  const parts: TaxPart[] = [];
  const round = (value: number) => Math.round(value * 100) / 100;
  if (entry.taxPercentage && entry.taxPercentage > 0) {
    parts.push({
      kind: 'percent',
      raw: entry.taxPercentage,
      amount: round((entry.incomeAmount * entry.taxPercentage) / 100),
      isPercent: true,
    });
  }
  if (entry.fixedTaxAmount && entry.fixedTaxAmount > 0) {
    parts.push({ kind: 'fixed', raw: entry.fixedTaxAmount, amount: entry.fixedTaxAmount, isPercent: false });
  }
  if (entry.customTaxAmount && entry.customTaxAmount > 0) {
    const isPercent = entry.customTaxType === 'PERCENT';
    const amount = isPercent
      ? round((entry.incomeAmount * entry.customTaxAmount) / 100)
      : entry.customTaxAmount;
    parts.push({ kind: 'custom', raw: entry.customTaxAmount, amount, isPercent });
  }
  return parts;
};

// One tax kind (ЄП/ЄСВ/ВС) aggregated over a period's entries.
export interface PeriodKind {
  kind: TaxPartKind;
  // Sum of this kind's tax amount over the period's entries.
  total: number;
  // True when every entry's part of this kind is paid.
  paid: boolean;
}

// Aggregates per-kind totals and paid state over a set of entries.
const aggregateKinds = (entries: TaxEntry[]): PeriodKind[] => {
  const totals: Record<TaxPartKind, number> = { percent: 0, fixed: 0, custom: 0 };
  const present: Record<TaxPartKind, boolean> = { percent: false, fixed: false, custom: false };
  const paid: Record<TaxPartKind, boolean> = { percent: true, fixed: true, custom: true };
  entries.forEach((entry) => {
    taxBreakdown(entry).forEach((part) => {
      present[part.kind] = true;
      totals[part.kind] += part.amount;
      // Legacy entries paid in full (paidAt only) count every kind as paid.
      if (!entry.paidAt && !entryPartPaidAt(entry, part.kind)) paid[part.kind] = false;
    });
  });
  return (['percent', 'fixed', 'custom'] as TaxPartKind[])
    .filter((kind) => present[kind])
    .map((kind) => ({ kind, total: Math.round(totals[kind] * 100) / 100, paid: paid[kind] }));
};

// Aggregated report for one period, derived from its tax entries.
export interface PeriodReport {
  key: string;
  period: TaxPeriod;
  // Quarter number (quarterly) or month 1–12 (monthly).
  periodNumber: number;
  year: number;
  totalIncome: number;
  totalTaxDue: number;
  // Tax amount still unpaid in this period (unpaid parts only).
  totalUnpaid: number;
  dueDate: string;
  // A period is paid when ALL its tax parts are paid.
  status: QuarterStatus;
  // True when only some of the period's tax parts are paid.
  partiallyPaid: boolean;
  paidAt?: string;
  // Per-kind totals and paid state (ЄП / ЄСВ / ВС).
  kinds: PeriodKind[];
}

const todayKey = (): string => toDateString(new Date());

// Builds the period reports for the given year from raw entries — quarterly
// reports (Q1–Q4) and monthly reports side by side, depending on the period
// each entry belongs to.
export const buildPeriodReports = (entries: TaxEntry[], year: number, dueDay: number): PeriodReport[] => {
  const reports: PeriodReport[] = [];

  // Quarterly
  for (let q = 1 as const; q <= 4; q += 1) {
    const quarterEntries = entries.filter((e) => e.period === 'QUARTERLY' && e.quarter === q && e.year === year);
    if (quarterEntries.length === 0) continue;
    const totalIncome = quarterEntries.reduce((sum, e) => sum + e.incomeAmount, 0);
    const kinds = aggregateKinds(quarterEntries);
    const totalTaxDue = Math.round(kinds.reduce((sum, k) => sum + k.total, 0) * 100) / 100;
    const totalUnpaid = Math.round(kinds.filter((k) => !k.paid).reduce((sum, k) => sum + k.total, 0) * 100) / 100;
    const allPaid = kinds.length > 0 && kinds.every((k) => k.paid);
    const anyPaid = kinds.some((k) => k.paid);
    const dueDate = quarterDueDate(q, year, dueDay);
    reports.push({
      key: `q${q}-${year}`,
      period: 'QUARTERLY',
      periodNumber: q,
      year,
      totalIncome,
      totalTaxDue,
      totalUnpaid,
      dueDate,
      status: allPaid ? 'PAID' : anyPaid ? 'ACCUMULATING' : dueDate < todayKey() ? 'DUE' : 'ACCUMULATING',
      partiallyPaid: anyPaid && !allPaid,
      paidAt: quarterEntries.find((e) => e.paidAt)?.paidAt,
      kinds,
    });
  }

  // Monthly
  const months = new Set<number>();
  entries.forEach((e) => {
    if (e.period !== 'MONTHLY' || e.year !== year) return;
    months.add(parseDateString(String(e.date).slice(0, 10)).getMonth());
  });
  [...months].sort((a, b) => a - b).forEach((month) => {
    const monthEntries = entries.filter((e) => {
      if (e.period !== 'MONTHLY' || e.year !== year) return false;
      return parseDateString(String(e.date).slice(0, 10)).getMonth() === month;
    });
    const totalIncome = monthEntries.reduce((sum, e) => sum + e.incomeAmount, 0);
    const kinds = aggregateKinds(monthEntries);
    const totalTaxDue = Math.round(kinds.reduce((sum, k) => sum + k.total, 0) * 100) / 100;
    const totalUnpaid = Math.round(kinds.filter((k) => !k.paid).reduce((sum, k) => sum + k.total, 0) * 100) / 100;
    const allPaid = kinds.length > 0 && kinds.every((k) => k.paid);
    const anyPaid = kinds.some((k) => k.paid);
    const dueDate = monthlyDueDate(year, month, dueDay);
    reports.push({
      key: `m${month}-${year}`,
      period: 'MONTHLY',
      periodNumber: month + 1,
      year,
      totalIncome,
      totalTaxDue,
      totalUnpaid,
      dueDate,
      status: allPaid ? 'PAID' : anyPaid ? 'ACCUMULATING' : dueDate < todayKey() ? 'DUE' : 'ACCUMULATING',
      partiallyPaid: anyPaid && !allPaid,
      paidAt: monthEntries.find((e) => e.paidAt)?.paidAt,
      kinds,
    });
  });

  reports.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return reports;
};

// Backwards-compatible alias used by callers that only care about quarters.
export const buildQuarterReports = (entries: TaxEntry[], year: number, dueDay = 20): PeriodReport[] =>
  buildPeriodReports(entries, year, dueDay).filter((r) => r.period === 'QUARTERLY');

// Tax reserve for the active period: the accumulated unpaid tax that should be
// kept aside from «hot» money. Quarterly entries are reserved per quarter,
// monthly entries per current month.
export const currentTaxReserve = (entries: TaxEntry[], now = new Date()): number => {
  const quarter = quarterOf(now);
  const year = now.getFullYear();
  return entries
    .filter((entry) => {
      if (entry.paidAt) return false;
      if (entry.period === 'QUARTERLY') return entry.quarter === quarter && entry.year === year;
      const d = parseDateString(String(entry.date).slice(0, 10));
      return d.getFullYear() === year && d.getMonth() === now.getMonth();
    })
    .reduce((sum, entry) => sum + entryUnpaidTax(entry), 0);
};

// Upcoming tax deadline: the nearest unpaid period whose due date has not
// passed yet (used by the calendar/dashboard reminders).
export const nextTaxDeadline = (
  entries: TaxEntry[],
  dueDay = 20
): { period: TaxPeriod; periodNumber: number; year: number; dueDate: string; amount: number } | null => {
  const now = new Date();
  const candidates: { period: TaxPeriod; periodNumber: number; year: number; dueDate: string; amount: number }[] = [];
  const years = [...new Set(entries.map((e) => e.year))];
  years.forEach((year) => {
    buildPeriodReports(entries, year, dueDay).forEach((report) => {
      if (report.status === 'PAID') return;
      candidates.push({
        period: report.period,
        periodNumber: report.periodNumber,
        year: report.year,
        dueDate: report.dueDate,
        amount: report.totalUnpaid,
      });
    });
  });
  candidates.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const upcoming = candidates.find((c) => c.dueDate >= toDateString(now));
  return upcoming ?? null;
};
