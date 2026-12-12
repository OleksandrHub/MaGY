import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';

interface PaginationProps {
  // Total number of items across all pages.
  total: number;
  // Current page (1-based); clamped to the valid range.
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  // Selectable page sizes, e.g. [5, 10, 15].
  pageSizes?: number[];
  className?: string;
}

// Compact pagination: page-size selector (5/10/15) + prev/next + counter.
export const Pagination: React.FC<PaginationProps> = ({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizes = [5, 10, 15],
  className,
}) => {
  const t = useT();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 text-xs text-magy-muted ${className ?? ''}`}
    >
      {pageSizes.length > 1 && (
      <div className="flex items-center gap-1.5">
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="bg-magy-surface-2 border border-magy-border rounded-md p-1 text-xs text-magy-text"
          aria-label={t('pagination.perPage')}
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>{t('pagination.perPage')}</span>
      </div>
      )}
      <div className="flex items-center gap-1.5">
        <span className="tabular-nums whitespace-nowrap">
          {from}–{to} {t('pagination.of')} {total}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="text-magy-muted hover:text-magy-text"
          aria-label="‹"
        >
          <ChevronLeftIcon />
        </Button>
        <span className="tabular-nums whitespace-nowrap">
          {safePage} / {pageCount}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={safePage >= pageCount}
          onClick={() => onPageChange(safePage + 1)}
          className="text-magy-muted hover:text-magy-text"
          aria-label="›"
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
};
