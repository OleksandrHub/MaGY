import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf, isString } from '@/utils/uiState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBudgetStore } from '../store/useBudgetStore';
import { HistoryFilters } from './HistoryFilters';
import { HistoryList } from './HistoryList';
import { allCategories } from '../utils';
import { ALL_FILTER, CARD_CLASS, HistoryPeriod } from '../types';
import type { HistoryPeriod as HistoryPeriodValue, HistoryTabProps } from '../types';

// #region Component

export const HistoryTab: React.FC<HistoryTabProps> = ({ onEditTransaction }) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const deleteTransaction = useBudgetStore((state) => state.deleteTransaction);

  const [storedWallet, setWallet] = usePersistedState('budget.history.wallet', ALL_FILTER, isString);
  const [category, setCategory] = usePersistedState(
    'budget.history.category',
    ALL_FILTER,
    isOneOf([ALL_FILTER, ...allCategories()])
  );
  const [period, setPeriod] = usePersistedState<HistoryPeriodValue>(
    'budget.history.period',
    HistoryPeriod.All,
    isOneOf(HistoryPeriod)
  );
  const [query, setQuery] = usePersistedState('budget.history.query', '', isString);

  const wallet = wallets.some((item) => item.id === storedWallet) ? storedWallet : ALL_FILTER;

  const resetFilters = () => {
    setWallet(ALL_FILTER);
    setCategory(ALL_FILTER);
    setPeriod(HistoryPeriod.All);
    setQuery('');
  };

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="flex-row items-center justify-between gap-2 flex-wrap">
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('finance.history.title')}
        </CardTitle>
        <HistoryFilters
          wallets={wallets}
          walletFilter={wallet}
          categoryFilter={category}
          periodFilter={period}
          query={query}
          onWalletChange={setWallet}
          onCategoryChange={setCategory}
          onPeriodChange={setPeriod}
          onQueryChange={setQuery}
        />
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-sm text-magy-muted">{t('finance.history.empty')}</p>
        ) : (
          <HistoryList
            key={`${wallet}:${category}:${period}:${query}`}
            transactions={transactions}
            wallets={wallets}
            rates={rates}
            walletFilter={wallet}
            categoryFilter={category}
            periodFilter={period}
            query={query}
            onEdit={onEditTransaction}
            onDelete={deleteTransaction}
            onResetFilters={resetFilters}
          />
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
