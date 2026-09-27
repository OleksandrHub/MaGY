import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { formatDateString } from '@/modules/tasks/dateUtils';
import { REPORT_PAGE_SIZE } from '../types';
import type { ReportNoteListProps } from '../types';

// #region Component

export const ReportNoteList: React.FC<ReportNoteListProps> = ({ title, rows, showDate }) => {
  const pages = usePagination(rows, REPORT_PAGE_SIZE);
  if (rows.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-bold text-magy-muted uppercase tracking-wide">
        {title} · {rows.length}
      </h4>
      <ul className="flex flex-col gap-1.5">
        {pages.items.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-magy-border bg-magy-surface-2 px-3 py-2 text-sm min-w-0"
          >
            <span className="text-magy-text truncate">{row.title}</span>
            {showDate && <span className="text-[11px] text-magy-muted shrink-0">{formatDateString(row.date)}</span>}
          </li>
        ))}
      </ul>
      {pages.hasPages && <Pagination {...pages.props} />}
    </div>
  );
};

// #endregion
