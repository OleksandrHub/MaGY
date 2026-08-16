import React, { useMemo, useState } from 'react';
import { useBudgetStore, toUAH, formatMoney, formatUAH, EXPENSE_CATEGORIES } from './store/useBudgetStore';
import { useTaxStore, buildQuarterReports, currentTaxReserve } from './store/useTaxStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { WalletModal } from './components/WalletModal';
import { TransactionModal } from './components/TransactionModal';
import { TaxEntryModal } from './components/TaxEntryModal';
import { PencilIcon, Trash2Icon, PlusIcon, WalletIcon, PiggyBankIcon, FlameIcon, SnowflakeIcon } from 'lucide-react';

const QUARTER_LABELS: Record<1 | 2 | 3 | 4, string> = { 1: 'Q1', 2: 'Q2', 3: 'Q3', 4: 'Q4' };

const CATEGORY_EMOJI: Record<string, string> = {
  'finance.category.food': '🍔',
  'finance.category.coffee': '☕',
  'finance.category.transport': '🚌',
  'finance.category.tech': '💻',
  'finance.category.entertainment': '🎬',
  'finance.category.health': '💊',
  'finance.category.taxes': '🧾',
  'finance.category.other': '📦',
};

/** Formats a number as UAH for the totals row. */
const moneyUAH = (amount: number): string => formatUAH(Math.round(amount * 100) / 100);

export const BudgetModule: React.FC = () => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const deleteWallet = useBudgetStore((state) => state.deleteWallet);
  const deleteTransaction = useBudgetStore((state) => state.deleteTransaction);
  const setRates = useBudgetStore((state) => state.setRates);
  const entries = useTaxStore((state) => state.entries);
  const markQuarterPaid = useTaxStore((state) => state.markQuarterPaid);
  const reopenQuarter = useTaxStore((state) => state.reopenQuarter);
  const deleteEntry = useTaxStore((state) => state.deleteEntry);

  const [walletModal, setWalletModal] = useState(false);
  const [editingWallet, setEditingWallet] = useState<undefined | { id: string }>(undefined);
  const [txModal, setTxModal] = useState(false);
  const [txWalletId, setTxWalletId] = useState<string | undefined>(undefined);
  const [txIncome, setTxIncome] = useState(false);
  const [taxModal, setTaxModal] = useState(false);

  /** All wallet balances converted to UAH (total assets). */
  const totalUAH = useMemo(
    () => wallets.reduce((sum, wallet) => sum + toUAH(wallet.currentBalance, wallet.currency, rates), 0),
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

  /** Tax reserve for the current quarter (kept aside from hot money). */
  const taxReserve = useMemo(() => currentTaxReserve(entries), [entries]);
  const availableToday = hotUAH - taxReserve;

  /** Transactions of the current week (Mon–Sun), sorted newest first. */
  const weekTransactions = useMemo(() => {
    const now = new Date();
    const day = (now.getDay() + 6) % 7; // Monday = 0
    const monday = new Date(now);
    monday.setDate(now.getDate() - day);
    const mondayKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
    return transactions
      .filter((tx) => tx.at.slice(0, 10) >= mondayKey)
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [transactions]);

  const weekExpenses = weekTransactions.filter((tx) => tx.amount < 0);

  const year = new Date().getFullYear();
  const quarterReports = useMemo(() => buildQuarterReports(entries, year), [entries, year]);

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  const openWalletModal = (walletId?: string) => {
    setEditingWallet(walletId ? { id: walletId } : undefined);
    setWalletModal(true);
  };

  const statusBadge = (status: 'ACCUMULATING' | 'DUE' | 'PAID') => {
    if (status === 'PAID')
      return <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">{t('finance.tax.paid')}</Badge>;
    if (status === 'DUE')
      return <Badge className="bg-magy-error! text-magy-dark-bg! font-bold">{t('finance.tax.due')}</Badge>;
    return <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">{t('finance.tax.accumulating')}</Badge>;
  };

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('finance.title')}</h2>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => {
              setTxIncome(false);
              setTxWalletId(undefined);
              setTxModal(true);
            }}
            className="bg-magy-error! text-magy-dark-bg! hover:bg-magy-error/80! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.transaction.expense')}
          </Button>
          <Button
            onClick={() => {
              setTxIncome(true);
              setTxWalletId(undefined);
              setTxModal(true);
            }}
            className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.transaction.income')}
          </Button>
          <Button
            onClick={() => openWalletModal()}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
          >
            <PlusIcon className="size-4" />
            {t('finance.wallet.new')}
          </Button>
        </div>
      </div>

      {/* ── Totals row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-magy-muted text-xs">
              <WalletIcon className="size-4 text-magy-lime-primary" />
              {t('finance.totals.total')}
            </div>
            <p className="mt-1 text-xl font-bold text-magy-lime-text">{moneyUAH(totalUAH)}</p>
          </CardContent>
        </Card>
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-magy-muted text-xs">
              <FlameIcon className="size-4 text-magy-error" />
              {t('finance.totals.hot')}
            </div>
            <p className="mt-1 text-xl font-bold text-magy-text">{moneyUAH(hotUAH)}</p>
          </CardContent>
        </Card>
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-magy-muted text-xs">
              <SnowflakeIcon className="size-4 text-magy-teal-primary" />
              {t('finance.totals.cold')}
            </div>
            <p className="mt-1 text-xl font-bold text-magy-text">{moneyUAH(coldUAH)}</p>
          </CardContent>
        </Card>
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-magy-muted text-xs">
              <PiggyBankIcon className="size-4 text-magy-violet-primary" />
              {t('finance.totals.available')}
            </div>
            <p className="mt-1 text-xl font-bold text-magy-violet-text">{moneyUAH(availableToday)}</p>
            {taxReserve > 0 && (
              <p className="mt-1 text-[11px] text-magy-muted">
                {t('finance.totals.reserved', { amount: moneyUAH(taxReserve) })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Masonry>
        {/* ── Wallets ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('finance.wallets')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {wallets.length === 0 && (
              <p className="text-sm text-magy-muted">{t('finance.wallets.empty')}</p>
            )}
            {wallets.map((wallet) => {
              const walletTx = transactions.filter((tx) => tx.walletId === wallet.id).slice(0, 4);
              return (
                <div
                  key={wallet.id}
                  className="rounded-lg border border-magy-border bg-magy-surface-2 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-magy-text">{wallet.name}</span>
                        {wallet.isHotMoney ? (
                          <Badge className="bg-magy-error/20! text-magy-error-text! border border-magy-error/40">
                            🔥 {t('finance.hot')}
                          </Badge>
                        ) : (
                          <Badge className="bg-magy-teal-primary/20! text-magy-teal-text! border border-magy-teal-primary/40">
                            ❄️ {t('finance.cold')}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-lg font-bold text-magy-lime-text">
                        {formatMoney(wallet.currentBalance, wallet.currency)}
                      </p>
                      <p className="text-[11px] text-magy-muted">
                        ≈ {moneyUAH(toUAH(wallet.currentBalance, wallet.currency, rates))}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t('goals.editAria')}
                        onClick={() => openWalletModal(wallet.id)}
                        className="text-magy-muted hover:text-magy-lime-text"
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t('goals.deleteAria')}
                        onClick={() => {
                          if (confirm(t('finance.wallet.deleteConfirm', { name: wallet.name }))) {
                            deleteWallet(wallet.id);
                          }
                        }}
                        className="text-magy-muted hover:text-magy-error-text"
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                      onClick={() => {
                        setTxWalletId(wallet.id);
                        setTxIncome(false);
                        setTxModal(true);
                      }}
                    >
                      − {t('finance.transaction.expense')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                      onClick={() => {
                        setTxWalletId(wallet.id);
                        setTxIncome(true);
                        setTxModal(true);
                      }}
                    >
                      + {t('finance.transaction.income')}
                    </Button>
                  </div>
                  {walletTx.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {walletTx.map((tx) => (
                        <li key={tx.id} className="flex items-center justify-between text-xs text-magy-muted">
                          <span className="flex items-center gap-1 min-w-0">
                            <span>{CATEGORY_EMOJI[tx.category] ?? '📦'}</span>
                            <span className="truncate">{t(tx.category)}</span>
                          </span>
                          <span className={tx.amount >= 0 ? 'text-magy-teal-text' : 'text-magy-error-text'}>
                            {tx.amount >= 0 ? '+' : ''}
                            {formatMoney(tx.amount, wallet.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

            {/* Exchange rates */}
            <div className="mt-1 rounded-lg border border-magy-border p-3">
              <p className="text-xs text-magy-muted mb-2">{t('finance.rates.title')}</p>
              <div className="flex flex-wrap gap-3">
                {(['USD', 'EUR'] as const).map((currency) => (
                  <label key={currency} className="flex items-center gap-2 text-xs text-magy-text">
                    <span>{currency}/UAH</span>
                    <DraftNumberInput
                      value={rates[currency]}
                      step={0.01}
                      min={0}
                      onChange={(value) => setRates({ ...rates, [currency]: value })}
                      className="w-20 bg-magy-surface-2 border-magy-border text-magy-text text-sm"
                    />
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── This week's transactions ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('finance.week.title')}
            </CardTitle>
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
              {t('finance.week.spent', {
                amount: moneyUAH(
                  weekExpenses.reduce((sum, tx) => sum + toUAH(-tx.amount, walletById(tx.walletId)?.currency ?? 'UAH', rates), 0)
                ),
              })}
            </Badge>
          </CardHeader>
          <CardContent>
            {weekTransactions.length === 0 ? (
              <p className="text-sm text-magy-muted">{t('finance.week.empty')}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {weekTransactions.slice(0, 12).map((tx) => {
                  const wallet = walletById(tx.walletId);
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-magy-surface-2 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span>{CATEGORY_EMOJI[tx.category] ?? '📦'}</span>
                          <span className="truncate text-magy-text">{t(tx.category)}</span>
                        </div>
                        <p className="text-[11px] text-magy-muted truncate">
                          {wallet?.name} · {tx.at.slice(0, 10)}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={tx.amount >= 0 ? 'font-bold text-magy-teal-text' : 'font-bold text-magy-error-text'}>
                          {tx.amount >= 0 ? '+' : ''}
                          {wallet ? formatMoney(tx.amount, wallet.currency) : ''}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t('goals.deleteAria')}
                          onClick={() => deleteTransaction(tx.id)}
                          className="text-magy-muted hover:text-magy-error-text"
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* ── Tax ledger ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              {t('finance.tax.ledgerTitle')}
            </CardTitle>
            <Button
              size="sm"
              onClick={() => setTaxModal(true)}
              className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold"
            >
              <PlusIcon className="size-4" />
              {t('finance.tax.addEntry')}
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {quarterReports.length === 0 && (
              <p className="text-sm text-magy-muted">{t('finance.tax.empty')}</p>
            )}
            {quarterReports.map((report) => (
              <div
                key={`${report.year}-${report.quarter}`}
                className="rounded-lg border border-magy-border bg-magy-surface-2 p-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm text-magy-text">
                      {QUARTER_LABELS[report.quarter]} {report.year}
                    </span>
                    {statusBadge(report.status)}
                  </div>
                  <div className="flex gap-1">
                    {report.status === 'PAID' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                        onClick={() => reopenQuarter(report.quarter, report.year)}
                      >
                        {t('finance.tax.reopen')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                        onClick={() => markQuarterPaid(report.quarter, report.year)}
                      >
                        ✓ {t('finance.tax.markPaid')}
                      </Button>
                    )}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-magy-muted">{t('finance.tax.income')}</p>
                    <p className="font-bold text-magy-text">{moneyUAH(report.totalIncome)}</p>
                  </div>
                  <div>
                    <p className="text-magy-muted">{t('finance.tax.taxDue')}</p>
                    <p className="font-bold text-magy-error-text">{moneyUAH(report.totalTaxDue)}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-magy-muted">
                  {t('finance.tax.deadline')}: {report.dueDate}
                </p>

                {entries
                  .filter((entry) => entry.quarter === report.quarter && entry.year === report.year)
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="mt-2 flex items-center justify-between gap-2 rounded-md bg-magy-surface px-2 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="text-magy-text">{moneyUAH(entry.incomeAmount)}</span>
                        {entry.note && <span className="text-magy-muted"> · {entry.note}</span>}
                        <span className="text-magy-muted"> · {entry.date.slice(0, 10)}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-magy-error-text">{moneyUAH(entry.calculatedTax)}</span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t('goals.deleteAria')}
                          onClick={() => deleteEntry(entry.id)}
                          className="text-magy-muted hover:text-magy-error-text"
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* ── Weekly expense summary by category ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('finance.week.byCategory')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weekExpenses.length === 0 ? (
              <p className="text-sm text-magy-muted">{t('finance.week.empty')}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {EXPENSE_CATEGORIES.map((category) => {
                  const total = weekExpenses
                    .filter((tx) => tx.category === category)
                    .reduce(
                      (sum, tx) => sum + toUAH(-tx.amount, walletById(tx.walletId)?.currency ?? 'UAH', rates),
                      0
                    );
                  if (total <= 0) return null;
                  return (
                    <li key={category} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-magy-text">
                        <span>{CATEGORY_EMOJI[category] ?? '📦'}</span>
                        {t(category)}
                      </span>
                      <span className="font-bold text-magy-text">{moneyUAH(total)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </Masonry>

      <WalletModal open={walletModal} onOpenChange={setWalletModal} wallet={wallets.find((w) => w.id === editingWallet?.id)} />
      <TransactionModal open={txModal} onOpenChange={setTxModal} defaultWalletId={txWalletId} defaultIncome={txIncome} />
      <TaxEntryModal open={taxModal} onOpenChange={setTaxModal} />
    </div>
  );
};
