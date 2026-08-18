import React, { useMemo, useState } from 'react';
import type { TaxEntry, Transaction, Wallet } from '@/types';
import {
  useBudgetStore,
  toUAH,
  formatMoney,
  formatUAH,
  EXPENSE_CATEGORIES,
  type ExchangeRates,
} from './store/useBudgetStore';
import {
  useTaxStore,
  buildPeriodReports,
  currentTaxReserve,
  taxBreakdown,
  type PeriodKind,
  type PeriodReport,
  type TaxPart,
  type TaxPartKind,
} from './store/useTaxStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { parseDateString, addDays, toDateString } from '@/modules/tasks/dateUtils';
import { Masonry } from '@/components/Masonry';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Pagination } from '@/components/ui/pagination';
import { WalletModal } from './components/WalletModal';
import { TransactionModal } from './components/TransactionModal';
import { TaxEntryModal } from './components/TaxEntryModal';
import { PencilIcon, Trash2Icon, PlusIcon, WalletIcon, PiggyBankIcon, FlameIcon, SnowflakeIcon, Settings2Icon } from 'lucide-react';

const QUARTER_LABELS: Record<1 | 2 | 3 | 4, string> = { 1: 'Q1', 2: 'Q2', 3: 'Q3', 4: 'Q4' };

/** Ukrainian month name for the monthly tax reports (index 0 = Січень). */
const MONTH_KEYS = [
  'month.jan',
  'month.feb',
  'month.mar',
  'month.apr',
  'month.may',
  'month.jun',
  'month.jul',
  'month.aug',
  'month.sep',
  'month.oct',
  'month.nov',
  'month.dec',
];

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
  const taxConfig = useTaxStore((state) => state.config);
  const setTaxConfig = useTaxStore((state) => state.setConfig);
  const markQuarterPaid = useTaxStore((state) => state.markQuarterPaid);
  const reopenQuarter = useTaxStore((state) => state.reopenQuarter);
  const markMonthPaid = useTaxStore((state) => state.markMonthPaid);
  const reopenMonth = useTaxStore((state) => state.reopenMonth);
  const deleteEntry = useTaxStore((state) => state.deleteEntry);
  const [editingEntry, setEditingEntry] = useState<TaxEntry | undefined>(undefined);

  const [walletModal, setWalletModal] = useState(false);
  const [editingWallet, setEditingWallet] = useState<undefined | { id: string }>(undefined);
  const [txModal, setTxModal] = useState(false);
  const [txWalletId, setTxWalletId] = useState<string | undefined>(undefined);
  const [txIncome, setTxIncome] = useState(false);
  const [taxModal, setTaxModal] = useState(false);
  const [historyWalletId, setHistoryWalletId] = useState('');
  const [walletPage, setWalletPage] = useState(1);
  const [walletPageSize, setWalletPageSize] = useState(5);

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

  /** Tax reserve for the active period (kept aside from the configured money pool). */
  const taxReserve = useMemo(
    () => (taxConfig.enabled ? currentTaxReserve(entries) : 0),
    [entries, taxConfig.enabled]
  );
  /** Where the tax reserve is kept: hot or cold money (default hot). */
  const reserveFromCold = taxConfig.reserveSource === 'COLD';
  const availableToday = reserveFromCold ? hotUAH : hotUAH - taxReserve;

  /** Wallets visible on the current page (paginated 5/10/15). */
  const walletPageCount = Math.max(1, Math.ceil(wallets.length / walletPageSize));
  const safeWalletPage = Math.min(walletPage, walletPageCount);
  const visibleWallets = wallets.slice(
    (safeWalletPage - 1) * walletPageSize,
    safeWalletPage * walletPageSize
  );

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
  const periodReports = useMemo(
    () => buildPeriodReports(entries, year, taxConfig.dueDay),
    [entries, year, taxConfig.dueDay]
  );

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  const openWalletModal = (walletId?: string) => {
    setEditingWallet(walletId ? { id: walletId } : undefined);
    setWalletModal(true);
  };

  /** Period display name: «Q3 2026» or «Серпень 2026». */
  const periodLabel = (report: PeriodReport) =>
    report.period === 'QUARTERLY'
      ? `${QUARTER_LABELS[report.periodNumber as 1 | 2 | 3 | 4]} ${report.year}`
      : `${t(MONTH_KEYS[(report.periodNumber - 1) % 12])} ${report.year}`;

  /** Short name of a tax kind: «ЄП» / «ЄСВ» / «ВС». */
  const kindLabel = (kind: TaxPartKind): string =>
    t(
      kind === 'percent'
        ? 'finance.tax.part.percent'
        : kind === 'fixed'
          ? 'finance.tax.part.fixed'
          : 'finance.tax.part.custom'
    );

  const statusBadge = (report: PeriodReport) => {
    if (report.status === 'PAID')
      return <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">{t('finance.tax.paid')}</Badge>;
    if (report.partiallyPaid)
      return <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">{t('finance.tax.partial')}</Badge>;
    if (report.status === 'DUE')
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
            {reserveFromCold && taxReserve > 0 && (
              <p className="mt-1 text-[11px] text-magy-muted">
                {t('finance.totals.reserved', { amount: moneyUAH(taxReserve) })}
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-magy-muted text-xs">
              <PiggyBankIcon className="size-4 text-magy-violet-primary" />
              {t('finance.totals.available')}
            </div>
            <p className="mt-1 text-xl font-bold text-magy-violet-text">{moneyUAH(availableToday)}</p>
            {taxReserve > 0 && !reserveFromCold && (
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
            {visibleWallets.map((wallet) => {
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

            {wallets.length > walletPageSize && (
              <Pagination
                total={wallets.length}
                page={safeWalletPage}
                pageSize={walletPageSize}
                onPageChange={setWalletPage}
                onPageSizeChange={(size) => {
                  setWalletPageSize(size);
                  setWalletPage(1);
                }}
                className="mt-1"
              />
            )}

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

        {/* ── Transaction history ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('finance.history.title')}
            </CardTitle>
            <select
              value={historyWalletId}
              onChange={(e) => setHistoryWalletId(e.target.value)}
              className="bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
              aria-label={t('finance.history.filter')}
            >
              <option value="">{t('finance.history.allWallets')}</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-magy-muted">{t('finance.history.empty')}</p>
            ) : (
              <HistoryList
                key={historyWalletId}
                transactions={transactions}
                wallets={wallets}
                rates={rates}
                walletFilter={historyWalletId}
                deleteTransaction={deleteTransaction}
              />
            )}
          </CardContent>
        </Card>

        {/* ── Tax config ── */}
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardHeader className="flex-row items-center gap-2">
            <Settings2Icon className="size-4 text-magy-violet-primary shrink-0" />
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              {t('finance.tax.settingsTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-magy-text block">{t('finance.tax.enabled')}</span>
                <span className="text-[11px] text-magy-muted">{t('finance.tax.enabledHint')}</span>
              </div>
              <Switch checked={taxConfig.enabled} onCheckedChange={(v) => setTaxConfig({ ...taxConfig, enabled: v })} />
            </div>

            {taxConfig.enabled && (
              <>
                <div className="h-px bg-magy-border" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-magy-muted mb-1 block">
                      {t('finance.tax.defaultPercentage')}
                    </label>
                    <DraftNumberInput
                      value={taxConfig.defaultPercentage}
                      step={0.1}
                      min={0}
                      max={100}
                      onChange={(value) => setTaxConfig({ ...taxConfig, defaultPercentage: value })}
                      className="bg-magy-surface-2 border-magy-border text-magy-text"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-magy-muted mb-1 block">
                      {t('finance.tax.monthlyFixed')}
                    </label>
                    <DraftNumberInput
                      value={taxConfig.monthlyFixed}
                      step={0.01}
                      min={0}
                      onChange={(value) => setTaxConfig({ ...taxConfig, monthlyFixed: value })}
                      className="bg-magy-surface-2 border-magy-border text-magy-text"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.period')}</label>
                  <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
                    {(['MONTHLY', 'QUARTERLY'] as const).map((period) => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => setTaxConfig({ ...taxConfig, period })}
                        className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                          taxConfig.period === period
                            ? 'bg-magy-violet-primary text-magy-dark-bg font-bold'
                            : 'text-magy-muted hover:text-magy-text'
                        }`}
                      >
                        {t(period === 'MONTHLY' ? 'finance.tax.periodMonthly' : 'finance.tax.periodQuarterly')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-magy-muted mb-1 block">
                    {t('finance.tax.dueDay')}
                  </label>
                  <DraftNumberInput
                    value={taxConfig.dueDay}
                    min={1}
                    max={28}
                    onChange={(value) => setTaxConfig({ ...taxConfig, dueDay: value })}
                    className="bg-magy-surface-2 border-magy-border text-magy-text w-24"
                  />
                </div>

                <div>
                  <label className="text-xs text-magy-muted mb-1 block">
                    {t('finance.tax.reserveSource')}
                  </label>
                  <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
                    {(['HOT', 'COLD'] as const).map((source) => (
                      <button
                        key={source}
                        type="button"
                        onClick={() => setTaxConfig({ ...taxConfig, reserveSource: source })}
                        className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                          (taxConfig.reserveSource ?? 'HOT') === source
                            ? 'bg-magy-violet-primary text-magy-dark-bg font-bold'
                            : 'text-magy-muted hover:text-magy-text'
                        }`}
                      >
                        {t(source === 'HOT' ? 'finance.tax.reserveHot' : 'finance.tax.reserveCold')}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Tax ledger (only when the tax system is enabled) ── */}
        {taxConfig.enabled && (
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-lg font-heading text-magy-violet-text">
                {t('finance.tax.ledgerTitle')}
              </CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingEntry(undefined);
                  setTaxModal(true);
                }}
                className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold"
              >
                <PlusIcon className="size-4" />
                {t('finance.tax.addEntry')}
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {periodReports.length === 0 && (
                <p className="text-sm text-magy-muted">{t('finance.tax.empty')}</p>
              )}
              {periodReports.map((report) => (
                <div
                  key={report.key}
                  className="rounded-lg border border-magy-border bg-magy-surface-2 p-3"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-sm text-magy-text">
                        {periodLabel(report)}
                      </span>
                      {statusBadge(report)}
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-magy-muted">{t('finance.tax.income')}</p>
                      <p className="font-bold text-magy-text">{moneyUAH(report.totalIncome)}</p>
                    </div>
                    <div>
                      <p className="text-magy-muted">{t('finance.tax.taxDue')}</p>
                      <p className="font-bold text-magy-error-text">{moneyUAH(report.totalUnpaid)}</p>
                      {report.totalTaxDue - report.totalUnpaid > 0 && (
                        <p className="text-[11px] text-magy-teal-text">
                          {t('finance.tax.paidSoFar')}: {moneyUAH(report.totalTaxDue - report.totalUnpaid)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Per-kind paid tracking: ЄП / ЄСВ / ВС marked separately */}
                  {report.kinds.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {report.kinds.map((kind: PeriodKind) => (
                        <div
                          key={kind.kind}
                          className="flex items-center justify-between gap-2 rounded-md bg-magy-surface px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-bold text-magy-text">{kindLabel(kind.kind)}</span>
                            <span
                              className={`text-xs ${kind.paid ? 'text-magy-teal-text' : 'text-magy-muted'}`}
                            >
                              {moneyUAH(kind.total)}
                            </span>
                          </div>
                          {kind.paid ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                              onClick={() =>
                                report.period === 'QUARTERLY'
                                  ? reopenQuarter(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind.kind)
                                  : reopenMonth(report.year, report.periodNumber - 1, kind.kind)
                              }
                            >
                              {t('finance.tax.reopen')}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                              onClick={() =>
                                report.period === 'QUARTERLY'
                                  ? markQuarterPaid(report.periodNumber as 1 | 2 | 3 | 4, report.year, kind.kind)
                                  : markMonthPaid(report.year, report.periodNumber - 1, kind.kind)
                              }
                            >
                              ✓ {t('finance.tax.markPaid')}
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-[11px] text-magy-muted">
                    {t('finance.tax.deadline')}: {report.dueDate}
                  </p>

                  <PeriodEntries
                    entries={entries.filter((entry) =>
                      report.period === 'QUARTERLY'
                        ? entry.period === 'QUARTERLY' && entry.quarter === report.periodNumber && entry.year === report.year
                        : entry.period === 'MONTHLY' &&
                          entry.year === report.year &&
                          parseDateString(String(entry.date).slice(0, 10)).getMonth() === report.periodNumber - 1
                    )}
                    onEdit={(entry) => {
                      setEditingEntry(entry);
                      setTaxModal(true);
                    }}
                    onDelete={deleteEntry}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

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
      <TaxEntryModal open={taxModal} onOpenChange={setTaxModal} entry={editingEntry} />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tax ledger entries of one period (paginated)                        */
/* ------------------------------------------------------------------ */

interface PeriodEntriesProps {
  entries: TaxEntry[];
  onEdit: (entry: TaxEntry) => void;
  onDelete: (id: string) => void;
}

/** Entries of a single tax period, paginated (5/10/15 per page). */
const PeriodEntries: React.FC<PeriodEntriesProps> = ({ entries, onEdit, onDelete }) => {
  const t = useT();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = entries.slice((safePage - 1) * pageSize, safePage * pageSize);

  /** Label of a tax part: «5%» / «ЄСВ» / «1.5%» / «Додатковий». */
  const partLabel = (part: TaxPart): string => {
    if (part.kind === 'percent') return `${part.raw}%`;
    if (part.kind === 'fixed') return t('finance.tax.breakdown.fixed');
    return part.isPercent ? `${part.raw}%` : t('finance.tax.breakdown.custom');
  };

  return (
    <>
      {visible.map((entry) => {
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
          page={safePage}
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

/* ------------------------------------------------------------------ */
/* Transaction history (grouped by day)                                */
/* ------------------------------------------------------------------ */

interface HistoryListProps {
  transactions: Transaction[];
  wallets: Wallet[];
  rates: ExchangeRates;
  walletFilter: string;
  deleteTransaction: (id: string) => void;
}

/**
 * Full history of money movements: newest first, grouped by day with a
 * per-day income/expense summary. Filterable by wallet.
 */
const HistoryList: React.FC<HistoryListProps> = ({
  transactions,
  wallets,
  rates,
  walletFilter,
  deleteTransaction,
}) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = transactions
    .filter((tx) => !walletFilter || tx.walletId === walletFilter)
    .sort((a, b) => b.at.localeCompare(a.at));

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  /** Group by day key, preserving newest-first order. */
  const groups = new Map<string, Transaction[]>();
  visible.forEach((tx) => {
    const day = tx.at.slice(0, 10);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(tx);
  });

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  /** Day label: «Сьогодні», «Вчора» or the formatted date. */
  const dayLabel = (day: string): string => {
    const today = toDateString(new Date());
    if (day === today) return t('finance.history.today');
    if (day === toDateString(addDays(new Date(), -1))) return t('finance.history.yesterday');
    return parseDateString(day).toLocaleDateString(language === 'en' ? 'en-US' : 'uk-UA', {
      day: 'numeric',
      month: 'long',
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {filtered.length === 0 ? (
        <p className="text-sm text-magy-muted">{t('finance.history.noMatch')}</p>
      ) : (
        <>
          {[...groups.entries()].map(([day, dayTx]) => {
          const dayIncome = dayTx
            .filter((tx) => tx.amount >= 0)
            .reduce((sum, tx) => sum + toUAH(tx.amount, walletById(tx.walletId)?.currency ?? 'UAH', rates), 0);
          const dayExpenses = dayTx
            .filter((tx) => tx.amount < 0)
            .reduce((sum, tx) => sum + toUAH(-tx.amount, walletById(tx.walletId)?.currency ?? 'UAH', rates), 0);
          return (
            <div key={day}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-magy-muted uppercase">{dayLabel(day)}</span>
                <span className="text-[11px] text-magy-muted">
                  {dayIncome > 0 && <span className="text-magy-teal-text">+{formatUAH(Math.round(dayIncome))}</span>}
                  {dayIncome > 0 && dayExpenses > 0 && '  '}
                  {dayExpenses > 0 && <span className="text-magy-error-text">−{formatUAH(Math.round(dayExpenses))}</span>}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {dayTx.map((tx) => {
                  const wallet = walletById(tx.walletId);
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-magy-surface-2 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{CATEGORY_EMOJI[tx.category] ?? '📦'}</span>
                        <div className="min-w-0">
                          <p className="truncate text-magy-text">{t(tx.category)}</p>
                          <p className="text-[11px] text-magy-muted truncate">
                            {wallet?.name}
                            {tx.note ? ` · ${tx.note}` : ''} · {tx.at.slice(11, 16)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={tx.amount >= 0 ? 'font-bold text-magy-teal-text' : 'font-bold text-magy-error-text'}>
                          {tx.amount >= 0 ? '+' : '−'}
                          {wallet ? formatMoney(Math.abs(tx.amount), wallet.currency) : ''}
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
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <Pagination
          total={filtered.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
        </>
      )}
    </div>
  );
};
