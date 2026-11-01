import { useState } from 'react';
import type { BudgetCustomCategory } from '@/types';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormError } from '@/components/ui/form-error';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useBudgetCategoryStore } from '../store/useBudgetCategoryStore';
import { firstEmoji, isCategoryNameTaken } from '../utils';
import {
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_CUSTOM_EMOJI,
  INPUT_CLASS,
  SURFACE_ROW_CLASS,
  TransactionKind,
} from '../types';
import type { CategoriesModalProps, TransactionKind as TransactionKindValue } from '../types';

// #region Internal helpers

const EMOJI_INPUT_CLASS = `w-12 shrink-0 px-1 text-center ${INPUT_CLASS}`;

const CategoryRow: React.FC<{ category: BudgetCustomCategory }> = ({ category }) => {
  const t = useT();
  const updateCategory = useBudgetCategoryStore((state) => state.updateCategory);
  const archiveCategory = useBudgetCategoryStore((state) => state.archiveCategory);
  const [name, setName] = useState(category.name);
  const [emoji, setEmoji] = useState(category.emoji);

  const commit = () => {
    const nextName = name.trim();
    const nextEmoji = firstEmoji(emoji) || category.emoji;
    const valid = nextName && !isCategoryNameTaken(nextName, category.kind, t, category.id);
    if (!valid) setName(category.name);
    setEmoji(nextEmoji);
    updateCategory(category.id, { name: valid ? nextName : category.name, emoji: nextEmoji });
  };

  return (
    <div className={`${SURFACE_ROW_CLASS} flex items-center gap-2`}>
      <Input
        value={emoji}
        onChange={(event) => setEmoji(event.target.value)}
        onBlur={commit}
        aria-label={t('finance.categories.emoji')}
        className={EMOJI_INPUT_CLASS}
      />
      <Input
        value={name}
        maxLength={CATEGORY_NAME_MAX_LENGTH}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        aria-label={t('finance.categories.name')}
        className={`flex-1 min-w-0 ${INPUT_CLASS}`}
      />
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t('finance.categories.delete', { name: category.name })}
        onClick={() => archiveCategory(category.id)}
        className="text-magy-muted hover:text-magy-error-text shrink-0"
      >
        <Trash2Icon />
      </Button>
    </div>
  );
};

// #endregion

// #region Component

export const CategoriesModal: React.FC<CategoriesModalProps> = ({ onClose, defaultKind }) => {
  const t = useT();
  const categories = useBudgetCategoryStore((state) => state.categories);
  const addCategory = useBudgetCategoryStore((state) => state.addCategory);

  const [kind, setKind] = useState<TransactionKindValue>(defaultKind ?? TransactionKind.Expense);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(DEFAULT_CUSTOM_EMOJI);
  const [error, setError] = useState<string | undefined>(undefined);

  const visible = categories.filter((item) => item.kind === kind && !item.archived);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('finance.categories.nameRequired'));
      return;
    }
    if (isCategoryNameTaken(trimmed, kind, t)) {
      setError(t('finance.categories.nameTaken'));
      return;
    }
    addCategory(trimmed, firstEmoji(emoji) || DEFAULT_CUSTOM_EMOJI, kind);
    setName('');
    setEmoji(DEFAULT_CUSTOM_EMOJI);
    setError(undefined);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('finance.categories.title')}
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
          {Object.values(TransactionKind).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setKind(value);
                setError(undefined);
              }}
              className={`flex-1 py-1.5 text-sm rounded-md cursor-pointer transition-colors ${
                kind === value
                  ? 'bg-magy-lime-primary text-magy-dark-bg font-bold'
                  : 'text-magy-muted hover:text-magy-text'
              }`}
            >
              {t(
                value === TransactionKind.Income
                  ? 'finance.transaction.income'
                  : 'finance.transaction.expense'
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
          {visible.length === 0 ? (
            <p className="text-sm text-magy-muted">{t('finance.categories.empty')}</p>
          ) : (
            visible.map((category) => <CategoryRow key={category.id} category={category} />)
          )}
        </div>

        <form onSubmit={submit}>
          <div className="flex items-center gap-2">
            <Input
              value={emoji}
              onChange={(event) => setEmoji(event.target.value)}
              aria-label={t('finance.categories.emoji')}
              className={EMOJI_INPUT_CLASS}
            />
            <Input
              value={name}
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              onChange={(event) => {
                setName(event.target.value);
                setError(undefined);
              }}
              placeholder={t('finance.categories.namePlaceholder')}
              aria-label={t('finance.categories.name')}
              className={`flex-1 min-w-0 ${INPUT_CLASS}`}
            />
            <Button
              type="submit"
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              <PlusIcon className="size-4" />
              {t('finance.categories.add')}
            </Button>
          </div>
          <FormError message={error} />
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
