import React, { useState } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { useT } from '@/i18n/useI18nStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';
import { DateField } from '@/components/DateField';
import { toDateString } from '@/modules/tasks/dateUtils';
import { useBudgetCategoryStore } from '../store/useBudgetCategoryStore';
import { categoriesFor, categoryEmoji, categoryLabel, isIncomeCategory, isSavingsCategory } from '../utils';
import { PlusIcon } from 'lucide-react';
import { formatMoney } from '../store/useBudgetStore';
import {
  AmountMode,
  BALANCE_EPSILON,
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_CUSTOM_EMOJI,
  DEFAULT_EXPENSE_CATEGORY,
  DEFAULT_INCOME_CATEGORY,
  INPUT_CLASS,
  INVESTMENT_CATEGORY,
  SELECT_CLASS,
  TransactionKind,
} from '../types';
import type { AmountMode as AmountModeValue, BudgetCategory, TransactionModalProps } from '../types';

// #region Component

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onOpenChange,
  defaultWalletId,
  defaultIncome,
  transaction,
}) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const addTransaction = useBudgetStore((state) => state.addTransaction);
  const updateTransaction = useBudgetStore((state) => state.updateTransaction);

  const isEditing = transaction !== undefined;
  const initialIncome = transaction ? transaction.amount >= 0 : (defaultIncome ?? false);

  const [walletId, setWalletId] = useState(transaction?.walletId ?? defaultWalletId ?? '');
  const [income, setIncome] = useState(initialIncome);
  const [amount, setAmount] = useState(transaction ? Math.abs(transaction.amount) : 0);
  const [category, setCategory] = useState<BudgetCategory>(
    (transaction?.category as BudgetCategory) ??
      (initialIncome ? DEFAULT_INCOME_CATEGORY : DEFAULT_EXPENSE_CATEGORY)
  );
  const [note, setNote] = useState(transaction?.note ?? '');
  const [date, setDate] = useState(
    transaction ? transaction.at.slice(0, 10) : toDateString(new Date())
  );
  const [mode, setMode] = useState<AmountModeValue>(AmountMode.Amount);
  const addCategory = useBudgetCategoryStore((state) => state.addCategory);
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [errorWallet, setErrorWallet] = useState(false);
  const [errorAmount, setErrorAmount] = useState(false);

  const wallet = wallets.find((item) => item.id === walletId);
  // The wallet balance already includes the transaction being edited, so the
  // baseline the typed final balance is compared against has to exclude it.
  const baseBalance = (wallet?.currentBalance ?? 0) - (transaction?.amount ?? 0);
  const [balance, setBalance] = useState(wallet?.currentBalance ?? 0);
  const delta = Math.round((balance - baseBalance) * 100) / 100;
  const balanceMode = mode === AmountMode.Balance;
  const effectiveAmount = balanceMode ? Math.abs(delta) : amount;
  const effectiveIncome = balanceMode ? delta > 0 : income;

  const isSaving = !effectiveIncome && isSavingsCategory(category);
  const offered = categoriesFor(effectiveIncome).filter(
    (option) => effectiveIncome || !isSavingsCategory(option)
  );
  const pickerCategories =
    offered.includes(category) || isIncomeCategory(category) !== effectiveIncome
      ? offered
      : [...offered, category];

  const switchKind = (asIncome: boolean) => {
    setIncome(asIncome);
    if (isIncomeCategory(category) !== asIncome || isSavingsCategory(category)) {
      setCategory(asIncome ? DEFAULT_INCOME_CATEGORY : DEFAULT_EXPENSE_CATEGORY);
    }
  };

  const switchToSaving = () => {
    setIncome(false);
    setCategory(INVESTMENT_CATEGORY);
  };

  const switchMode = (next: AmountModeValue) => {
    setMode(next);
    if (next === AmountMode.Balance) {
      setBalance(baseBalance + (income ? amount : -amount));
    } else if (Math.abs(delta) >= BALANCE_EPSILON) {
      setAmount(Math.abs(delta));
      switchKind(delta > 0);
    }
    setErrorAmount(false);
  };

  const selectWallet = (nextWalletId: string) => {
    setWalletId(nextWalletId);
    const next = wallets.find((item) => item.id === nextWalletId);
    setBalance(next?.currentBalance ?? 0);
    if (errorWallet && nextWalletId) setErrorWallet(false);
    setErrorAmount(false);
  };

  const createCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    const kind = effectiveIncome ? TransactionKind.Income : TransactionKind.Expense;
    setCategory(addCategory(name, DEFAULT_CUSTOM_EMOJI, kind));
    setNewCategoryName('');
    setNewCategoryOpen(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const walletMissing = !walletId;
    const amountInvalid = balanceMode ? Math.abs(delta) < BALANCE_EPSILON : amount <= 0;
    setErrorWallet(walletMissing);
    setErrorAmount(amountInvalid);
    if (walletMissing || amountInvalid) return;

    const resolvedCategory =
      balanceMode && isIncomeCategory(category) !== effectiveIncome
        ? effectiveIncome
          ? DEFAULT_INCOME_CATEGORY
          : DEFAULT_EXPENSE_CATEGORY
        : category;
    const signed = effectiveIncome ? effectiveAmount : -effectiveAmount;
    const at = transaction
      ? date === transaction.at.slice(0, 10)
        ? transaction.at
        : `${date}T12:00:00`
      : date === toDateString(new Date())
        ? new Date().toISOString()
        : `${date}T12:00:00`;
    if (transaction) {
      updateTransaction(transaction.id, {
        amount: signed,
        category: resolvedCategory,
        note: note.trim() || undefined,
        at,
      });
    } else {
      addTransaction(
        walletId,
        signed,
        resolvedCategory,
        note.trim() || undefined,
        at,
      );
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t(
              isEditing
                ? "finance.transaction.editTitle"
                : "finance.transaction.newTitle",
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t("finance.transaction.wallet")}
            </label>
            <select
              value={walletId}
              onChange={(event) => selectWallet(event.target.value)}
              disabled={isEditing}
              aria-invalid={errorWallet}
              className={`${SELECT_CLASS} ${errorWallet ? "border-magy-error-text/70" : ""} ${
                isEditing ? "opacity-60" : ""
              }`}
            >
              <option value="">—</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
            <FormError
              message={
                errorWallet
                  ? t("finance.transaction.walletRequired")
                  : undefined
              }
            />
          </div>

          <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
            {[AmountMode.Amount, AmountMode.Balance].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => switchMode(value)}
                className={`flex-1 py-1.5 text-xs rounded-md cursor-pointer transition-colors ${
                  mode === value
                    ? "bg-magy-lime-primary text-magy-dark-bg font-bold"
                    : "text-magy-muted hover:text-magy-text"
                }`}
              >
                {t(
                  value === AmountMode.Amount
                    ? "finance.transaction.modeAmount"
                    : "finance.transaction.modeBalance",
                )}
              </button>
            ))}
          </div>

          <div
            className={`flex gap-1 bg-magy-surface-2 rounded-md p-1 ${
              balanceMode ? "hidden" : ""
            }`}
          >
            {[false, true].map((isIncome) => (
              <button
                key={String(isIncome)}
                type="button"
                onClick={() => switchKind(isIncome)}
                className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                  income === isIncome && !isSaving
                    ? isIncome
                      ? "bg-magy-teal-primary text-magy-dark-bg font-bold"
                      : "bg-magy-error text-magy-dark-bg font-bold"
                    : "text-magy-muted hover:text-magy-text"
                }`}
              >
                {t(
                  isIncome
                    ? "finance.transaction.income"
                    : "finance.transaction.expense",
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={switchToSaving}
              className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                isSaving
                  ? "bg-magy-violet-primary text-magy-dark-bg font-bold"
                  : "text-magy-muted hover:text-magy-text"
              }`}
            >
              {t("finance.transaction.saving")}
            </button>
          </div>
          {isSaving && !balanceMode && (
            <p className="-mt-2 text-xs text-magy-muted">{t("finance.transaction.savingHint")}</p>
          )}

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t(
                balanceMode
                  ? "finance.transaction.finalBalance"
                  : "finance.transaction.amount",
              )}
            </label>
            <DraftNumberInput
              value={balanceMode ? balance : amount}
              step={0.01}
              min={balanceMode ? undefined : 0}
              onChange={(value) => {
                if (balanceMode) setBalance(value);
                else setAmount(value);
                if (errorAmount) setErrorAmount(false);
              }}
              className={`bg-magy-surface-2 text-magy-text ${
                errorAmount ? "border-magy-error-text/70" : "border-magy-border"
              }`}
            />
            {balanceMode && wallet && (
              <p className="mt-1 text-xs text-magy-muted">
                {t("finance.transaction.currentBalance", {
                  amount: formatMoney(baseBalance, wallet.currency),
                })}
                {Math.abs(delta) >= BALANCE_EPSILON && (
                  <span
                    className={`ml-2 font-bold ${
                      effectiveIncome
                        ? "text-magy-teal-text"
                        : "text-magy-error-text"
                    }`}
                  >
                    {t(
                      effectiveIncome
                        ? "finance.transaction.computedIncome"
                        : "finance.transaction.computedExpense",
                      { amount: formatMoney(Math.abs(delta), wallet.currency) },
                    )}
                  </span>
                )}
              </p>
            )}
            {balanceMode && !wallet && (
              <p className="mt-1 text-xs text-magy-muted">
                {t("finance.transaction.finalBalanceHint")}
              </p>
            )}
            <FormError
              message={
                errorAmount
                  ? t(
                      balanceMode
                        ? "finance.transaction.balanceUnchanged"
                        : "finance.transaction.amountRequired",
                    )
                  : undefined
              }
            />
          </div>

          <div className={isSaving ? "hidden" : ""}>
            <label className="text-xs text-magy-muted mb-1 block">
              {t("finance.transaction.category")}
            </label>
            <div className="flex gap-2">
              <select
                value={
                  isIncomeCategory(category) === effectiveIncome
                    ? category
                    : effectiveIncome
                      ? DEFAULT_INCOME_CATEGORY
                      : DEFAULT_EXPENSE_CATEGORY
                }
                onChange={(event) =>
                  setCategory(event.target.value as BudgetCategory)
                }
                className={SELECT_CLASS}
              >
                {pickerCategories.map((key) => (
                  <option key={key} value={key}>
                    {categoryEmoji(key)} {categoryLabel(key, t)}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('finance.categories.createOption')}
                aria-expanded={newCategoryOpen}
                onClick={() => setNewCategoryOpen((open) => !open)}
                className="border-magy-border text-magy-muted hover:text-magy-text shrink-0"
              >
                <PlusIcon className="size-4" />
              </Button>
            </div>
            {newCategoryOpen && (
              <div className="mt-2 flex gap-2">
                <Input
                  autoFocus
                  value={newCategoryName}
                  maxLength={CATEGORY_NAME_MAX_LENGTH}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    createCategory();
                  }}
                  placeholder={t('finance.categories.namePlaceholder')}
                  aria-label={t('finance.categories.name')}
                  className={`flex-1 min-w-0 ${INPUT_CLASS}`}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={createCategory}
                  className="border-magy-border text-magy-text shrink-0"
                >
                  {t('finance.categories.add')}
                </Button>
              </div>
            )}
          </div>

          {/* The app's own picker, not the OS one — see TaxEntryModal. */}
          <DateField
            label={t("finance.transaction.date")}
            value={date}
            placeholder={t("finance.transaction.date")}
            max={toDateString(new Date())}
            clearable={false}
            onChange={setDate}
          />

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t("finance.transaction.note")}
            </label>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("finance.transaction.notePlaceholder")}
              className={INPUT_CLASS}
            />
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t("delete.cancel")}
            </Button>
            <Button
              type="submit"
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {t(
                isEditing
                  ? "finance.transaction.save"
                  : "finance.transaction.add",
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
