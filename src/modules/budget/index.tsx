import { useMemo, useState } from 'react';
import type { TaxEntry, Transaction, Wallet } from '@/types';
import { useBudgetStore, toUAH } from './store/useBudgetStore';
import {
  useTaxStore,
  buildPeriodReports,
  currentTaxReserve,
  type PeriodReport,
  type TaxPartKind,
} from './store/useTaxStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Pagination } from '@/components/ui/pagination';
import { paginate } from '@/utils/paginate';
import { PlusIcon, ArrowLeftRightIcon } from 'lucide-react';
import { WalletModal } from './components/WalletModal';
import { TransactionModal } from './components/TransactionModal';
import { TransferModal } from './components/TransferModal';
import { TaxEntryModal } from './components/TaxEntryModal';
import { DeleteWalletDialog } from './components/DeleteWalletDialog';
import { TotalsRow } from './components/TotalsRow';
import { WalletCard } from './components/WalletCard';
import { HistoryFilters } from './components/HistoryFilters';
import { HistoryList } from './components/HistoryList';
import { CategoryList } from './components/CategoryList';
import { TransactionRow } from './components/TransactionRow';
import { TaxSettingsCard } from './components/TaxSettingsCard';
import { TaxLedgerCard } from './components/TaxLedgerCard';
import {
  categoryTotals,
  mondayKey,
  moneyUAH,
  sumUAH,
  weekTransactions as weekOf,
} from './utils';
import {
  ALL_FILTER,
  CARD_CLASS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INPUT_CLASS,
  RATE_CURRENCIES,
  WALLET_PAGE_SIZE,
  WEEK_PREVIEW_COUNT,
} from './types';

// #region Component

export const BudgetModule: React.FC = () => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const deleteWallet = useBudgetStore((state) => state.deleteWallet);
  const deleteTransaction = useBudgetStore((state) => state.deleteTransaction);
  const setRates = useBudgetStore((state) => state.setRates);

  const entries = useTaxStore((state) => state.entries);
  const taxConfig = useTaxStore((state) => state.config);
  const setTaxConfig = useTaxStore((state) => state.setConfig);
  const markQuarterPaid = useTaxStore((state) => state.markQuarterPaid);
  const reopenQuarter = useTaxStore((state) => state.reopenQuarter);
  const markMonthPaid = useTaxStore((state) => state.markMonthPaid);
  const reopenMonth = useTaxStore((state) => state.reopenMonth);
  const deleteEntry = useTaxStore((state) => state.deleteEntry);

  const [walletModal, setWalletModal] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState<string | undefined>(undefined);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | undefined>(undefined);
  const [txModal, setTxModal] = useState(false);
  const [txWalletId, setTxWalletId] = useState<string | undefined>(undefined);
  const [txIncome, setTxIncome] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined);
  const [transferModal, setTransferModal] = useState(false);
  const [taxModal, setTaxModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TaxEntry | undefined>(undefined);
  const [historyWalletId, setHistoryWalletId] = useState(ALL_FILTER);
  const [historyCategory, setHistoryCategory] = useState(ALL_FILTER);
  const [walletPage, setWalletPage] = useState(1);
  const [walletPageSize, setWalletPageSize] = useState(WALLET_PAGE_SIZE);

  const totalUAH = useMemo(
    () =>
      wallets.reduce(
        (sum, wallet) => sum + toUAH(wallet.currentBalance, wallet.currency, rates),
        0
      ),
    [wallets, rates]
  );
  const hotUAH = useMemo(
    () =>
      wallets
        .filter((wallet) => wallet.isHotMoney)
        .reduce((sum, wallet) => sum + toUAH(wallet.currentBalance, wallet.currency, rates), 0),
    [wallets, rates]
  );
  const coldUAH = totalUAH - hotUAH;

  const taxReserve = useMemo(
    () => (taxConfig.enabled ? currentTaxReserve(entries) : 0),
    [entries, taxConfig.enabled]
  );
  const reserveFromCold = taxConfig.reserveSource === 'COLD';
  const availableToday = reserveFromCold ? hotUAH : hotUAH - taxReserve;

  const visibleWallets = paginate(wallets, walletPage, walletPageSize);

  const week = useMemo(() => weekOf(transactions, mondayKey()), [transactions]);
  const weekExpenses = useMemo(() => week.filter((tx) => tx.amount < 0), [week]);
  const weekIncome = useMemo(() => week.filter((tx) => tx.amount >= 0), [week]);

  const expenseTotals = useMemo(
    () => categoryTotals(weekExpenses, wallets, rates, EXPENSE_CATEGORIES),
    [weekExpenses, wallets, rates]
  );
  const incomeTotals = useMemo(
    () => categoryTotals(weekIncome, wallets, rates, INCOME_CATEGORIES),
    [weekIncome, wallets, rates]
  );

  const year = new Date().getFullYear();
  const periodReports = useMemo(
    () => buildPeriodReports(entries, year, taxConfig.dueDay),
    [entries, year, taxConfig.dueDay]
  );

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  const openTransaction = (walletId: string | undefined, income: boolean) => {
    setEditingTx(undefined);
    setTxWalletId(walletId);
    setTxIncome(income);
    setTxModal(true);
  };

  const openEditTransaction = (transaction: Transaction) => {
    setEditingTx(transaction);
    setTxWalletId(transaction.walletId);
    setTxModal(true);
  };

  const openWalletModal = (walletId?: string) => {
    setEditingWalletId(walletId);
    setWalletModal(true);
  };

  const deletingCount = deletingWallet
    ? transactions.filter((tx) => tx.walletId === deletingWallet.id).length
    : 0;

  const confirmDeleteWallet = () => {
    if (deletingWallet) deleteWallet(deletingWallet.id);
    setDeletingWallet(undefined);
  };

  const markPaid = (report: PeriodReport, kind: TaxPartKind) =>
    report.period === 'QUARTERLY'
      ? markQuarterPaid(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind)
      : markMonthPaid(report.year, report.periodNumber - 1, kind);

  const reopen = (report: PeriodReport, kind: TaxPartKind) =>
    report.period === 'QUARTERLY'
      ? reopenQuarter(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind)
      : reopenMonth(report.year, report.periodNumber - 1, kind);

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('finance.title')}</h2>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => openTransaction(undefined, false)}
            className="bg-magy-error! text-magy-dark-bg! hover:bg-magy-error/80! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.transaction.expense')}
          </Button>
          <Button
            onClick={() => openTransaction(undefined, true)}
            className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.transaction.income')}
          </Button>
          {wallets.length > 1 && (
            <Button
              onClick={() => setTransferModal(true)}
              variant="outline"
              className="border-magy-border text-magy-text font-body font-bold"
            >
              <ArrowLeftRightIcon className="size-4" />
              {t('finance.transfer.title')}
            </Button>
          )}
          <Button
            onClick={() => openWalletModal()}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.wallet.new')}
          </Button>
        </div>
      </div>

      <TotalsRow
        total={totalUAH}
        hot={hotUAH}
        cold={coldUAH}
        available={availableToday}
        taxReserve={taxReserve}
        reserveFromCold={reserveFromCold}
      />

      <Masonry>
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
            {visibleWallets.items.map((wallet) => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                transactions={transactions.filter((tx) => tx.walletId === wallet.id)}
                rates={rates}
                onEdit={openWalletModal}
                onDelete={setDeletingWallet}
                onAddTransaction={openTransaction}
              />
            ))}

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

            <div className="mt-1 rounded-lg border border-magy-border p-3">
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
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('finance.week.title')}
            </CardTitle>
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
              {t('finance.week.spent', {
                amount: moneyUAH(sumUAH(weekExpenses, wallets, rates)),
              })}
            </Badge>
          </CardHeader>
          <CardContent>
            {week.length === 0 ? (
              <p className="text-sm text-magy-muted">{t('finance.week.empty')}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {week.slice(0, WEEK_PREVIEW_COUNT).map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    wallet={walletById(transaction.walletId)}
                    onEdit={openEditTransaction}
                    onDelete={deleteTransaction}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader className="flex-row items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('finance.history.title')}
            </CardTitle>
            <HistoryFilters
              wallets={wallets}
              walletFilter={historyWalletId}
              categoryFilter={historyCategory}
              onWalletChange={setHistoryWalletId}
              onCategoryChange={setHistoryCategory}
            />
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-magy-muted">{t('finance.history.empty')}</p>
            ) : (
              <HistoryList
                key={`${historyWalletId}:${historyCategory}`}
                transactions={transactions}
                wallets={wallets}
                rates={rates}
                walletFilter={historyWalletId}
                categoryFilter={historyCategory}
                onEdit={openEditTransaction}
                onDelete={deleteTransaction}
              />
            )}
          </CardContent>
        </Card>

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

        <Card className={CARD_CLASS}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('finance.week.byCategory')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryList totals={expenseTotals} emptyLabel={t('finance.week.empty')} />
          </CardContent>
        </Card>

        <Card className={CARD_CLASS}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('finance.week.incomeByCategory')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryList totals={incomeTotals} emptyLabel={t('finance.week.noIncome')} />
          </CardContent>
        </Card>
      </Masonry>

      <WalletModal
        open={walletModal}
        onOpenChange={setWalletModal}
        wallet={walletById(editingWalletId ?? '')}
      />
      <TransactionModal
        key={txModal ? (editingTx?.id ?? `new:${txWalletId ?? ''}:${txIncome}`) : 'tx-closed'}
        open={txModal}
        onOpenChange={setTxModal}
        defaultWalletId={txWalletId}
        defaultIncome={txIncome}
        transaction={editingTx}
      />
      <TransferModal
        key={transferModal ? 'transfer-open' : 'transfer-closed'}
        open={transferModal}
        onOpenChange={setTransferModal}
      />
      <TaxEntryModal open={taxModal} onOpenChange={setTaxModal} entry={editingEntry} />
      <DeleteWalletDialog
        wallet={deletingWallet}
        transactionCount={deletingCount}
        onConfirm={confirmDeleteWallet}
        onCancel={() => setDeletingWallet(undefined)}
      />
    </div>
  );
};

// #endregion
