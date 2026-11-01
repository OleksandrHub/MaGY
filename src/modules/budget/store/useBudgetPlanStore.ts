import { create } from 'zustand';
import { toast } from 'sonner';
import type { BudgetPlanItem } from '@/types';
import { db } from '@/lib/db';
import { t } from '@/utils/i18n';
import { isArchivedCategory, planItemId } from '../utils';

// #region Types

interface BudgetPlanState {
  items: BudgetPlanItem[];
  init: () => Promise<void>;
  setPlanned: (month: string, category: string, planned: number) => void;
  removeLine: (month: string, category: string) => void;
  // Adds the source month's lines the target lacks; returns how many were added.
  copyMissingLines: (fromMonth: string, toMonth: string) => number;
}

// #endregion

// #region Store

export const useBudgetPlanStore = create<BudgetPlanState>()((set, get) => ({
  items: [],

  init: async () => {
    set({ items: await db.budgetPlans.toArray() });
  },

  setPlanned: (month, category, planned) => {
    const item: BudgetPlanItem = { id: planItemId(month, category), month, category, planned };
    const exists = get().items.some((current) => current.id === item.id);
    set({
      items: exists
        ? get().items.map((current) => (current.id === item.id ? item : current))
        : [...get().items, item],
    });
    void db.budgetPlans.put(item);
  },

  removeLine: (month, category) => {
    const id = planItemId(month, category);
    const removed = get().items.find((item) => item.id === id);
    if (!removed) return;
    set({ items: get().items.filter((item) => item.id !== id) });
    void db.budgetPlans.delete(id);

    toast.success(t('toast.planLineDeleted'), {
      action: {
        label: t('toast.undo'),
        onClick: () => {
          if (get().items.some((item) => item.id === id)) return;
          set({ items: [...get().items, removed] });
          void db.budgetPlans.put(removed);
        },
      },
    });
  },

  copyMissingLines: (fromMonth, toMonth) => {
    const existing = new Set(
      get().items.filter((item) => item.month === toMonth).map((item) => item.category)
    );
    const added = get()
      .items.filter(
        (item) =>
          item.month === fromMonth && !existing.has(item.category) && !isArchivedCategory(item.category)
      )
      .map((item) => ({ ...item, id: planItemId(toMonth, item.category), month: toMonth }));
    if (added.length === 0) return 0;
    set({ items: [...get().items, ...added] });
    void db.budgetPlans.bulkPut(added);
    toast.success(t('toast.planCopied', { count: added.length }));
    return added.length;
  },
}));

// #endregion
