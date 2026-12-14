import type { LocalTableName } from '@/lib/db';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useBudgetStore } from '@/modules/budget/store/useBudgetStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useBudgetPlanStore } from '@/modules/budget/store/useBudgetPlanStore';
import { useBudgetCategoryStore } from '@/modules/budget/store/useBudgetCategoryStore';

const reloadBudget = () => useBudgetStore.getState().init();

const RELOADERS: Record<LocalTableName, () => Promise<void>> = {
  tasks: () => useTaskStore.getState().init(),
  projects: () => useProjectStore.getState().init(),
  notes: () => useNoteStore.getState().init(),
  goals: () => useGoalStore.getState().init(),
  wallets: reloadBudget,
  transactions: reloadBudget,
  taxEntries: () => useTaxStore.getState().init(),
  budgetPlans: () => useBudgetPlanStore.getState().init(),
  budgetCategories: () => useBudgetCategoryStore.getState().init(),
};

export const refreshStores = async (tables: readonly LocalTableName[]): Promise<void> => {
  const reloaders = new Set(tables.map((name) => RELOADERS[name]));
  await Promise.all([...reloaders].map((reload) => reload()));
};
