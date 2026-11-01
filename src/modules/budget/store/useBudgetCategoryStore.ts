import { create } from 'zustand';
import { toast } from 'sonner';
import type { BudgetCustomCategory } from '@/types';
import { db } from '@/lib/db';
import { t } from '@/utils/i18n';
import { CUSTOM_CATEGORY_PREFIX, DEFAULT_CUSTOM_EMOJI } from '../types';
import type { CustomCategoryId } from '../types';

// #region Types

interface BudgetCategoryState {
  categories: BudgetCustomCategory[];
  init: () => Promise<void>;
  // Returns the id of the created, revived or already existing category.
  addCategory: (name: string, emoji: string, kind: BudgetCustomCategory['kind']) => CustomCategoryId;
  updateCategory: (id: string, updates: Pick<BudgetCustomCategory, 'name' | 'emoji'>) => void;
  // Soft delete: past transactions keep their label — see docs/dev/budget-plan.md.
  archiveCategory: (id: string) => void;
}

// #endregion

// #region Internal helpers

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// #endregion

// #region Store

export const useBudgetCategoryStore = create<BudgetCategoryState>()((set, get) => {
  const replace = (next: BudgetCustomCategory) => {
    set({ categories: get().categories.map((item) => (item.id === next.id ? next : item)) });
    void db.budgetCategories.put(next);
  };

  return {
    categories: [],

    init: async () => {
      set({ categories: await db.budgetCategories.toArray() });
    },

    addCategory: (name, emoji, kind) => {
      const existing = get().categories.find(
        (item) => item.kind === kind && sameName(item.name, name)
      );
      if (existing) {
        if (existing.archived) replace({ ...existing, emoji: emoji || existing.emoji, archived: false });
        return existing.id as CustomCategoryId;
      }
      const category: BudgetCustomCategory = {
        id: `${CUSTOM_CATEGORY_PREFIX}${crypto.randomUUID()}`,
        name: name.trim(),
        emoji: emoji || DEFAULT_CUSTOM_EMOJI,
        kind,
      };
      set({ categories: [...get().categories, category] });
      void db.budgetCategories.put(category);
      return category.id as CustomCategoryId;
    },

    updateCategory: (id, updates) => {
      const current = get().categories.find((item) => item.id === id);
      if (current) replace({ ...current, ...updates });
    },

    archiveCategory: (id) => {
      const current = get().categories.find((item) => item.id === id);
      if (!current) return;
      replace({ ...current, archived: true });
      toast.success(t('toast.categoryDeleted'), {
        action: {
          label: t('toast.undo'),
          onClick: () => replace({ ...current, archived: false }),
        },
      });
    },
  };
});

// #endregion
