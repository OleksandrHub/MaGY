import { useMemo, useState } from 'react';
import type { TaxEntry } from '@/types';
import { Masonry } from '@/components/Masonry';
import {
  useTaxStore,
  buildPeriodReports,
  type PeriodReport,
  type TaxPartKind,
} from '../store/useTaxStore';
import { TaxEntryModal } from './TaxEntryModal';
import { TaxLedgerCard } from './TaxLedgerCard';
import { TaxSettingsCard } from './TaxSettingsCard';

// #region Component

export const TaxesTab: React.FC = () => {
  const entries = useTaxStore((state) => state.entries);
  const taxConfig = useTaxStore((state) => state.config);
  const setTaxConfig = useTaxStore((state) => state.setConfig);
  const markQuarterPaid = useTaxStore((state) => state.markQuarterPaid);
  const reopenQuarter = useTaxStore((state) => state.reopenQuarter);
  const markMonthPaid = useTaxStore((state) => state.markMonthPaid);
  const reopenMonth = useTaxStore((state) => state.reopenMonth);
  const deleteEntry = useTaxStore((state) => state.deleteEntry);

  const [taxModal, setTaxModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TaxEntry | undefined>(undefined);

  const year = new Date().getFullYear();
  const periodReports = useMemo(
    () => buildPeriodReports(entries, year, taxConfig.dueDay),
    [entries, year, taxConfig.dueDay]
  );

  const markPaid = (report: PeriodReport, kind: TaxPartKind) =>
    report.period === 'QUARTERLY'
      ? markQuarterPaid(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind)
      : markMonthPaid(report.year, report.periodNumber - 1, kind);

  const reopen = (report: PeriodReport, kind: TaxPartKind) =>
    report.period === 'QUARTERLY'
      ? reopenQuarter(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind)
      : reopenMonth(report.year, report.periodNumber - 1, kind);

  return (
    <>
      <Masonry>
        <TaxSettingsCard config={taxConfig} onChange={setTaxConfig} />
        {taxConfig.enabled && (
          <TaxLedgerCard
            reports={periodReports}
            entries={entries}
            onAddEntry={() => {
              setEditingEntry(undefined);
              setTaxModal(true);
            }}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setTaxModal(true);
            }}
            onDeleteEntry={deleteEntry}
            onMarkPaid={markPaid}
            onReopen={reopen}
          />
        )}
      </Masonry>
      <TaxEntryModal open={taxModal} onOpenChange={setTaxModal} entry={editingEntry} />
    </>
  );
};

// #endregion
