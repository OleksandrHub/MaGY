import { useMemo, useState } from 'react';
import type { Transaction, Wallet } from '@/types';
import { useBudgetStore, toUAH } from './store/useBudgetStore';
import { useBudgetCategoryStore } from './store/useBudgetCategoryStore';
import { useTaxStore, currentTaxReserve } from './store/useTaxStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PlusIcon, ArrowLeftRightIcon, MoreHorizontalIcon, ScaleIcon, TagsIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { WalletModal } from './components/WalletModal';
import { TransactionModal } from './components/TransactionModal';
import { TransferModal } from './components/TransferModal';
import { ReconcileModal } from './components/ReconcileModal';
import { DeleteWalletDialog } from './components/DeleteWalletDialog';
import { CategoriesModal } from './components/CategoriesModal';
import { TotalsRow } from './components/TotalsRow';
import { PlanTab } from './components/PlanTab';
import { OverviewTab } from './components/OverviewTab';
import { HistoryTab } from './components/HistoryTab';
import { TaxesTab } from './components/TaxesTab';
import { BUDGET_TAB_LABEL_KEYS, BudgetTab } from './types';
import type { BudgetTab as BudgetTabValue, TransactionKind } from './types';

// #region Component

export const BudgetModule: React.FC = () => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const deleteWallet = useBudgetStore((state) => state.deleteWallet);

  useBudgetCategoryStore((state) => state.categories);

  const entries = useTaxStore((state) => state.entries);
  const taxConfig = useTaxStore((state) => state.config);

  const [tab, setTab] = usePersistedState<BudgetTabValue>(
    'budget.tab',
    BudgetTab.Plan,
    isOneOf(BudgetTab)
  );
  const [walletModal, setWalletModal] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState<string | undefined>(undefined);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | undefined>(undefined);
  const [txModal, setTxModal] = useState(false);
  const [txWalletId, setTxWalletId] = useState<string | undefined>(undefined);
  const [txIncome, setTxIncome] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined);
  const [transferModal, setTransferModal] = useState(false);
  const [reconcileModal, setReconcileModal] = useState(false);
  const [categoriesModal, setCategoriesModal] = useState(false);
  const [categoriesKind, setCategoriesKind] = useState<TransactionKind | undefined>(undefined);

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

  const openCategories = (kind?: TransactionKind) => {
    setCategoriesKind(kind);
    setCategoriesModal(true);
  };

  const deletingCount = deletingWallet
    ? transactions.filter((tx) => tx.walletId === deletingWallet.id).length
    : 0;

  const confirmDeleteWallet = () => {
    if (deletingWallet) deleteWallet(deletingWallet.id);
    setDeletingWallet(undefined);
  };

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
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" className="border-magy-border text-magy-text font-body font-bold">
                  <MoreHorizontalIcon className="size-4" />
                  {t('finance.more')}
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-52 bg-magy-surface border border-magy-border text-magy-text">
              {wallets.length > 1 && (
                <DropdownMenuItem onClick={() => setTransferModal(true)}>
                  <ArrowLeftRightIcon />
                  {t('finance.transfer.title')}
                </DropdownMenuItem>
              )}
              {wallets.length > 0 && (
                <DropdownMenuItem onClick={() => setReconcileModal(true)}>
                  <ScaleIcon />
                  {t('finance.reconcile.open')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => openCategories()}>
                <TagsIcon />
                {t('finance.categories.title')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openWalletModal()}>
                <PlusIcon />
                {t('finance.wallet.new')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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

      <Tabs value={tab} onValueChange={(value) => setTab(value as BudgetTabValue)}>
        <TabsList className="sticky top-0 z-10 flex w-full justify-start h-auto p-0 mb-4 gap-1 rounded-none bg-magy-bg border-b border-magy-border overflow-x-auto overflow-y-hidden">
          {Object.values(BudgetTab).map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-none border-b-2 border-transparent px-4 py-2.5 font-body text-magy-muted hover:text-magy-text data-[state=active]:border-magy-lime-primary data-[state=active]:bg-transparent data-[state=active]:text-magy-lime-text data-[state=active]:font-bold data-[state=active]:shadow-none"
            >
              {t(BUDGET_TAB_LABEL_KEYS[value])}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={BudgetTab.Plan} className="mt-0">
          <PlanTab onManageCategories={openCategories} />
        </TabsContent>
        <TabsContent value={BudgetTab.Overview} className="mt-0">
          <OverviewTab
            onEditWallet={openWalletModal}
            onDeleteWallet={setDeletingWallet}
            onAddTransaction={openTransaction}
            onEditTransaction={openEditTransaction}
          />
        </TabsContent>
        <TabsContent value={BudgetTab.History} className="mt-0">
          <HistoryTab onEditTransaction={openEditTransaction} />
        </TabsContent>
        <TabsContent value={BudgetTab.Taxes} className="mt-0">
          <TaxesTab />
        </TabsContent>
      </Tabs>

      <WalletModal
        open={walletModal}
        onOpenChange={setWalletModal}
        wallet={wallets.find((wallet) => wallet.id === editingWalletId)}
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
      <ReconcileModal
        key={reconcileModal ? 'reconcile-open' : 'reconcile-closed'}
        open={reconcileModal}
        onOpenChange={setReconcileModal}
      />
      {categoriesModal && (
        <CategoriesModal defaultKind={categoriesKind} onClose={() => setCategoriesModal(false)} />
      )}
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
