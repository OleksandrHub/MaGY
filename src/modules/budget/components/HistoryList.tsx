import { useMemo, useState } from 'react';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { Pagination } from '@/components/ui/pagination';
import { parseDateString, addDays, toDateString } from '@/modules/tasks/dateUtils';
import { localeFor } from '@/lib/formatDateTime';
import { paginate } from '@/utils/paginate';
import { formatUAH } from '../store/useBudgetStore';
import { groupByDay, sortByAtDesc } from '../utils';
import { TransactionRow } from './TransactionRow';
import { ALL_FILTER, HISTORY_PAGE_SIZE } from '../types';
import type { HistoryListProps } from '../types';

// #region Component

export const HistoryList: React.FC<HistoryListProps> = ({
  transactions,
  wallets,
  rates,
  walletFilter,
  categoryFilter,
  onEdit,
  onDelete,
}) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(HISTORY_PAGE_SIZE);

  const filtered = useMemo(
    () =>
      sortByAtDesc(
        transactions.filter(
          (transaction) =>
            (walletFilter === ALL_FILTER || transaction.walletId === walletFilter) &&
            (categoryFilter === ALL_FILTER || transaction.category === categoryFilter)
        )
      ),
    [transactions, walletFilter, categoryFilter]
  );

  const visible = paginate(filtered, page, pageSize);
  const groups = useMemo(
    () => groupByDay(visible.items, wallets, rates),
    [visible.items, wallets, rates]
  );

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  const dayLabel = (day: string): string => {
    if (day === toDateString(new Date())) return t('finance.history.today');
    if (day === toDateString(addDays(new Date(), -1))) return t('finance.history.yesterday');
    return parseDateString(day).toLocaleDateString(localeFor(language), {
      day: 'numeric',
      month: 'long',
    });
  };

  if (filtered.length === 0) {
    return <p className="text-sm text-magy-muted">{t('finance.history.noMatch')}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.day}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-magy-muted uppercase">
              {dayLabel(group.day)}
            </span>
            <span className="text-[11px] text-magy-muted flex items-center gap-2">
              {group.income > 0 && (
                <span className="text-magy-teal-text">+{formatUAH(Math.round(group.income))}</span>
              )}
              {group.expenses > 0 && (
                <span className="text-magy-error-text">
                  −{formatUAH(Math.round(group.expenses))}
                </span>
              )}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {group.transactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                wallet={walletById(transaction.walletId)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
      <Pagination
        total={filtered.length}
        page={visible.page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </div>
  );
};

// #endregion
