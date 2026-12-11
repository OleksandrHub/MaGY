import { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { paginate } from '@/utils/paginate';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Pagination } from '@/components/ui/pagination';
import { useBudgetStore } from '../store/useBudgetStore';
import { CategoryList } from './CategoryList';
import { TransactionRow } from './TransactionRow';
import { WalletCard } from './WalletCard';
import {
  categoryTotals,
  isSavingsCategory,
  knownCategories,
  mondayKey,
  monthKey,
  moneyUAH,
  sumUAH,
  weekTransactions as weekOf,
} from '../utils';
import {
  CARD_CLASS,
  FLUID_GRID_CLASS,
  INPUT_CLASS,
  RATE_CURRENCIES,
  RecapScope,
  WALLET_PAGE_SIZE,
  WEEK_PREVIEW_COUNT,
} from '../types';
import type { OverviewTabProps, RecapScope as RecapScopeValue } from '../types';

// #region Component

export const OverviewTab: React.FC<OverviewTabProps> = ({
  onEditWallet,
  onDeleteWallet,
  onAddTransaction,
  onEditTransaction,
}) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const setRates = useBudgetStore((state) => state.setRates);
  const deleteTransaction = useBudgetStore((state) => state.deleteTransaction);

  const [recapScope, setRecapScope] = usePersistedState<RecapScopeValue>(
    'budget.recap.scope',
    RecapScope.Week,
    isOneOf(RecapScope)
  );
  const [walletPage, setWalletPage] = useState(1);
  const [walletPageSize, setWalletPageSize] = useState(WALLET_PAGE_SIZE);

  const visibleWallets = paginate(wallets, walletPage, walletPageSize);
  const isWeek = recapScope === RecapScope.Week;

  const recapFrom = isWeek ? mondayKey() : monthKey();
  const recap = useMemo(() => weekOf(transactions, recapFrom), [transactions, recapFrom]);
  const recapExpenses = useMemo(
    () => recap.filter((tx) => tx.amount < 0 && !isSavingsCategory(tx.category)),
    [recap]
  );
  const recapIncome = useMemo(() => recap.filter((tx) => tx.amount >= 0), [recap]);

  const expenseTotals = useMemo(
    () => categoryTotals(recapExpenses, wallets, rates, knownCategories(false)),
    [recapExpenses, wallets, rates]
  );
  const incomeTotals = useMemo(
    () => categoryTotals(recapIncome, wallets, rates, knownCategories(true)),
    [recapIncome, wallets, rates]
  );

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  return (
    <div className="flex flex-col gap-4">
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle className="text-lg font-heading text-magy-lime-text">
            {t('finance.wallets')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {wallets.length === 0 && (
            <p className="text-sm text-magy-muted">{t('finance.wallets.empty')}</p>
          )}
          <div className={FLUID_GRID_CLASS}>
            {visibleWallets.items.map((wallet) => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                transactions={transactions.filter((tx) => tx.walletId === wallet.id)}
                rates={rates}
                onEdit={onEditWallet}
                onDelete={onDeleteWallet}
                onAddTransaction={onAddTransaction}
              />
            ))}

            <div className="rounded-lg border border-magy-border p-3">
              <p className="text-xs text-magy-muted mb-2">{t('finance.rates.title')}</p>
              <div className="flex flex-wrap gap-3">
                {RATE_CURRENCIES.map((currency) => (
                  <label key={currency} className="flex items-center gap-2 text-xs text-magy-text">
                    <span>{currency}/UAH</span>
                    <DraftNumberInput
                      value={rates[currency]}
                      step={0.01}
                      min={0}
                      onChange={(value) => setRates({ ...rates, [currency]: value })}
                      className={`w-20 ${INPUT_CLASS} text-sm`}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {wallets.length > walletPageSize && (
            <Pagination
              total={wallets.length}
              page={visibleWallets.page}
              pageSize={walletPageSize}
              onPageChange={setWalletPage}
              onPageSizeChange={(size) => {
                setWalletPageSize(size);
                setWalletPage(1);
              }}
              className="mt-1"
            />
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className={CARD_CLASS}>
          <CardHeader className="flex-row items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t(isWeek ? 'finance.week.title' : 'finance.month.title')}
            </CardTitle>
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex gap-0.5 bg-magy-surface-2 rounded-md p-0.5">
                {Object.values(RecapScope).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setRecapScope(scope)}
                    className={`px-2 py-1 text-xs rounded cursor-pointer transition-colors ${
                      recapScope === scope
                        ? 'bg-magy-teal-primary text-magy-dark-bg font-bold'
                        : 'text-magy-muted hover:text-magy-text'
                    }`}
                  >
                    {t(
                      scope === RecapScope.Week
                        ? 'finance.history.periodWeek'
                        : 'finance.history.periodMonth'
                    )}
                  </button>
                ))}
              </div>
              <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                {t('finance.week.spent', {
                  amount: moneyUAH(sumUAH(recapExpenses, wallets, rates)),
                })}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {recap.length === 0 ? (
              <p className="text-sm text-magy-muted">
                {t(isWeek ? 'finance.week.empty' : 'finance.month.empty')}
              </p>
            ) : (
              <div className={FLUID_GRID_CLASS}>
                {recap.slice(0, WEEK_PREVIEW_COUNT).map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    wallet={walletById(transaction.walletId)}
                    onEdit={onEditTransaction}
                    onDelete={deleteTransaction}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className={`${CARD_CLASS} flex-1`}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-lime-text">
                {t(isWeek ? 'finance.week.byCategory' : 'finance.month.byCategory')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryList totals={expenseTotals} emptyLabel={t('finance.week.empty')} />
            </CardContent>
          </Card>

          <Card className={`${CARD_CLASS} flex-1`}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-teal-text">
                {t(isWeek ? 'finance.week.incomeByCategory' : 'finance.month.incomeByCategory')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryList totals={incomeTotals} emptyLabel={t('finance.week.noIncome')} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

// #endregion
