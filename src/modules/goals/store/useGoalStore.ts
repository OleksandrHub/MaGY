import { create } from 'zustand';
import { toast } from 'sonner';
import type { Goal } from '@/types';
import { db } from '@/lib/db';
import { t } from '@/utils/i18n';
import { DEFAULT_PERIOD } from '../types';
import type { GoalUpdates } from '../types';
import { makeMilestone, reorderMilestones, toggleMilestone } from '../utils';

// #region Types

interface GoalState {
  goals: Goal[];
  init: () => Promise<void>;
  addGoal: (draft: GoalUpdates) => void;
  updateGoal: (id: string, updates: GoalUpdates) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  removeMilestone: (goalId: string, milestoneId: string) => void;
}

// #endregion

// #region Store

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
      period: draft.period ?? DEFAULT_PERIOD,
      targetDate: draft.targetDate,
      projectIds: draft.projectIds ?? [],
      milestones: draft.milestones ?? [],
      why: draft.why,
      createdAt: new Date().toISOString(),
    };
    const goals = [goal, ...get().goals];
    set({ goals });
    void db.goals.bulkPut(goals);
    toast.success(t('toast.goalCreated'));
  },

  updateGoal: (id, updates) => {
    const goals = get().goals.map((goal) => (goal.id === id ? { ...goal, ...updates } : goal));
    set({ goals });
    void db.goals.bulkPut(goals);
    toast.success(t('toast.goalUpdated'));
  },

  deleteGoal: (id) => {
    const goals = get().goals.filter((goal) => goal.id !== id);
    set({ goals });
    void db.goals.delete(id);
    toast.success(t('toast.goalDeleted'));
  },

  addMilestone: (goalId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const goals = get().goals.map((goal) =>
      goal.id === goalId
        ? {
            ...goal,
            milestones: [...(goal.milestones ?? []), makeMilestone(trimmed, (goal.milestones ?? []).length)],
          }
        : goal
    );
    set({ goals });
    void db.goals.bulkPut(goals);
  },

  toggleMilestone: (goalId, milestoneId) => {
    const goals = get().goals.map((goal) =>
      goal.id === goalId
        ? { ...goal, milestones: toggleMilestone(goal.milestones ?? [], milestoneId) }
        : goal
    );
    set({ goals });
    void db.goals.bulkPut(goals);
  },

  removeMilestone: (goalId, milestoneId) => {
    const goals = get().goals.map((goal) =>
      goal.id === goalId
        ? {
            ...goal,
            milestones: reorderMilestones(
              (goal.milestones ?? []).filter((milestone) => milestone.id !== milestoneId)
            ),
          }
        : goal
    );
    set({ goals });
    void db.goals.bulkPut(goals);
  },
}));

// #endregion
