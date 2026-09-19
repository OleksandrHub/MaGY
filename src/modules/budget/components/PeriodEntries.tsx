import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { paginate } from '@/utils/paginate';
import { taxBreakdown, type TaxPart } from '../store/useTaxStore';
import { moneyUAH } from '../utils';
import { ENTRIES_PAGE_SIZE } from '../types';
import type { PeriodEntriesProps } from '../types';

// #region Component

export const PeriodEntries: React.FC<PeriodEntriesProps> = ({ entries, onEdit, onDelete }) => {
  const t = useT();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(ENTRIES_PAGE_SIZE);

  const visible = paginate(entries, page, pageSize);

  const partLabel = (part: TaxPart): string => {
    if (part.kind === 'percent') return `${part.raw}%`;
    if (part.kind === 'fixed') return t('finance.tax.breakdown.fixed');
    return part.isPercent ? `${part.raw}%` : t('finance.tax.breakdown.custom');
  };

  return (
    <>
      {visible.items.map((entry) => {
        const parts = taxBreakdown(entry);
        return (
          <div
            key={entry.id}
            className="mt-2 flex items-start justify-between gap-2 rounded-md bg-magy-surface px-2 py-1.5 text-xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-magy-text">{moneyUAH(entry.incomeAmount)}</span>
                {parts.map((part, index) => (
                  <span
                    key={index}
                    className="text-magy-muted"
                    title={`${partLabel(part)} = ${moneyUAH(part.amount)}`}
                  >
                    {partLabel(part)} = {moneyUAH(part.amount)}
                    {index < parts.length - 1 ? ' +' : ''}
                  </span>
                ))}
              </div>
              {entry.note && <p className="text-magy-muted truncate">{entry.note}</p>}
              <p className="text-magy-muted">{entry.date.slice(0, 10)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-bold text-magy-error-text">{moneyUAH(entry.calculatedTax)}</span>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={t('goals.editAria')}
                onClick={() => onEdit(entry)}
                className="text-magy-muted hover:text-magy-lime-text"
              >
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={t('goals.deleteAria')}
                onClick={() => onDelete(entry.id)}
                className="text-magy-muted hover:text-magy-error-text"
              >
                <Trash2Icon />
              </Button>
            </div>
          </div>
        );
      })}
      {entries.length > pageSize && (
        <Pagination
          total={entries.length}
          page={visible.page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          className="mt-2"
        />
      )}
    </>
  );
};

// #endregion
