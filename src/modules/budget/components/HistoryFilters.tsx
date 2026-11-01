import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { SearchIcon } from 'lucide-react';
import { allCategories, categoryEmoji, categoryLabel } from '../utils';
import { ALL_FILTER, FILTER_SELECT_CLASS, HISTORY_PERIOD_KEYS, HistoryPeriod } from '../types';
import type { HistoryFiltersProps, HistoryPeriod as HistoryPeriodValue } from '../types';

// #region Component

export const HistoryFilters: React.FC<HistoryFiltersProps> = ({
  wallets,
  walletFilter,
  categoryFilter,
  periodFilter,
  query,
  onWalletChange,
  onCategoryChange,
  onPeriodChange,
  onQueryChange,
}) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <div className="relative">
        <SearchIcon className="absolute left-2 top-1/2 -translate-y-1/2 size-3 text-magy-muted pointer-events-none" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('finance.history.search')}
          aria-label={t('finance.history.search')}
          className="h-[30px] w-36 pl-7 bg-magy-surface-2 border-magy-border text-magy-text text-xs"
        />
      </div>
      <select
        value={periodFilter}
        onChange={(event) => onPeriodChange(event.target.value as HistoryPeriodValue)}
        className={FILTER_SELECT_CLASS}
        aria-label={t('finance.history.periodFilter')}
      >
        {Object.values(HistoryPeriod).map((period) => (
          <option key={period} value={period}>
            {t(HISTORY_PERIOD_KEYS[period])}
          </option>
        ))}
      </select>
      <select
        value={walletFilter}
        onChange={(event) => onWalletChange(event.target.value)}
        className={FILTER_SELECT_CLASS}
        aria-label={t('finance.history.filter')}
      >
        <option value={ALL_FILTER}>{t('finance.history.allWallets')}</option>
        {wallets.map((wallet) => (
          <option key={wallet.id} value={wallet.id}>
            {wallet.name}
          </option>
        ))}
      </select>
      <select
        value={categoryFilter}
        onChange={(event) => onCategoryChange(event.target.value)}
        className={FILTER_SELECT_CLASS}
        aria-label={t('finance.history.categoryFilter')}
      >
        <option value={ALL_FILTER}>{t('finance.history.allCategories')}</option>
        {allCategories().map((category) => (
          <option key={category} value={category}>
            {categoryEmoji(category)} {categoryLabel(category, t)}
          </option>
        ))}
      </select>
    </div>
  );
};

// #endregion
