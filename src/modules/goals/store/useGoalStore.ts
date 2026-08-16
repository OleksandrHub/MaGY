import { create } from 'zustand';
import { toast } from 'sonner';
import type { Goal, GoalPeriod } from '@/types';
import { db } from '@/lib/db';
import { useI18nStore } from '@/i18n/useI18nStore';

export type GoalUpdates = Partial<Pick<Goal, 'title' | 'period' | 'targetDate' | 'projectIds'>>;

interface GoalState {
  goals: Goal[];
  /** Loads goals from the Dexie `goals` table at startup. */
  init: () => Promise<void>;
  addGoal: (draft: GoalUpdates) => void;
  updateGoal: (id: string, updates: GoalUpdates) => void;
  deleteGoal: (id: string) => void;
}

/**
 * Goals store backed by the Dexie `goals` table (Local-First).
 * Same pattern as tasks/projects/notes: in-memory state for the UI, write-through
 * to IndexedDB on every mutation.
 */
export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],

  init: async () => {
    const goals = await db.goals.toArray();
    set({ goals });
  },

  addGoal: (draft) => {
    const goal: Goal = {
      id: crypto.randomUUID(),
      title: draft.title ?? '',
      period: draft.period ?? 'QUARTER',
      targetDate: draft.targetDate,
      projectIds: draft.projectIds ?? [],
      createdAt: new Date().toISOString(),
    };
    const goals = [goal, ...get().goals];
    set({ goals });
    void db.goals.bulkPut(goals);
    toast.success(useI18nStore.getState().t('toast.goalCreated'));
  },

  updateGoal: (id, updates) => {
    const goals = get().goals.map((goal) => (goal.id === id ? { ...goal, ...updates } : goal));
    set({ goals });
    void db.goals.bulkPut(goals);
    toast.success(useI18nStore.getState().t('toast.goalUpdated'));
  },

  deleteGoal: (id) => {
    const goals = get().goals.filter((goal) => goal.id !== id);
    set({ goals });
    // Remove from IndexedDB too — bulkPut only adds/updates, it never deletes.
    void db.goals.delete(id);
    void db.goals.bulkPut(goals);
    toast.success(useI18nStore.getState().t('toast.goalDeleted'));
  },
}));

/** Label helper for the goal period, used by the module and the modal. */
export const GOAL_PERIODS: { value: GoalPeriod; emoji: string; labelKey: string }[] = [
  { value: 'YEAR', emoji: '🎯', labelKey: 'goals.period.year' },
  { value: 'QUARTER', emoji: '🗓️', labelKey: 'goals.period.quarter' },
  { value: 'MONTH', emoji: '🌙', labelKey: 'goals.period.month' },
];
