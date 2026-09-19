import { useT } from '@/i18n/useI18nStore';
import { allCategories, categoryEmoji } from '../utils';
import { ALL_FILTER, FILTER_SELECT_CLASS } from '../types';
import type { HistoryFiltersProps } from '../types';

// #region Component

export const HistoryFilters: React.FC<HistoryFiltersProps> = ({
  wallets,
  walletFilter,
  categoryFilter,
  onWalletChange,
  onCategoryChange,
}) => {
  const t = useT();

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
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
            {categoryEmoji(category)} {t(category)}
          </option>
        ))}
      </select>
    </div>
  );
};

// #endregion
