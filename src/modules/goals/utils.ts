import type { Goal, GoalMilestone } from '@/types';
import type { Project } from '@/modules/projects/types';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { goalProgress } from '@/lib/progress';
import { parseDateString, todayDateString } from '@/modules/tasks/dateUtils';
import {
  DEFAULT_ACCENT,
  FULL_PERCENT,
  GOAL_PERIODS,
  GoalPace,
  GoalSort,
  PACE_TOLERANCE_PCT,
  PERIOD_SPAN_DAYS,
  SOON_DAYS,
} from './types';
import type {
  GoalDeadline,
  GoalPeriodOption,
  GoalProgressBreakdown,
  GoalStatus,
} from './types';

// #region Internal helpers

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const daysBetween = (from: string, to: string): number =>
  Math.round((parseDateString(to).getTime() - parseDateString(from).getTime()) / MS_PER_DAY);

const clampPercent = (value: number): number =>
  Math.max(0, Math.min(FULL_PERCENT, Math.round(value)));

// #endregion

// #region Public API

export const periodMeta = (period: Goal['period']): GoalPeriodOption | undefined =>
  GOAL_PERIODS.find((option) => option.value === period);

export const sortedMilestones = (goal: Goal): GoalMilestone[] =>
  [...(goal.milestones ?? [])].sort((a, b) => a.order - b.order);

export const nextMilestone = (goal: Goal): GoalMilestone | undefined =>
  sortedMilestones(goal).find((milestone) => !milestone.isCompleted);

export const goalAccent = (goal: Goal, projects: Project[]): string => {
  const linked = projects.find((project) => goal.projectIds.includes(project.id));
  return linked ? PROJECT_COLOR_HEX[linked.color] : DEFAULT_ACCENT;
};

export const linkedProjects = (goal: Goal, projects: Project[]): Project[] =>
  projects.filter((project) => goal.projectIds.includes(project.id));

export const progressOf = (
  goal: Goal,
  tasksByProject: (projectId: string) => { isCompleted: boolean; subtasks: { isCompleted: boolean }[] }[]
): GoalProgressBreakdown => {
  const milestones = goal.milestones ?? [];
  const totalMilestones = milestones.length;
  const doneMilestones = milestones.filter((milestone) => milestone.isCompleted).length;

  const hasMilestones = totalMilestones > 0;
  const hasProjects = goal.projectIds.length > 0;

  const milestonePercent = hasMilestones
    ? (doneMilestones / totalMilestones) * FULL_PERCENT
    : 0;
  const projectPercent = hasProjects ? goalProgress(goal.projectIds, tasksByProject) : 0;

  const percent = hasMilestones && hasProjects
    ? Math.round((milestonePercent + projectPercent) / 2)
    : hasMilestones
      ? Math.round(milestonePercent)
      : hasProjects
        ? projectPercent
        : 0;

  return {
    percent: clampPercent(percent),
    fromMilestones: hasMilestones,
    fromProjects: hasProjects,
    doneMilestones,
    totalMilestones,
  };
};

export const deadlineOf = (goal: Goal, today: string = todayDateString()): GoalDeadline | undefined => {
  if (!goal.targetDate) return undefined;
  const daysLeft = daysBetween(today, goal.targetDate);
  const span = PERIOD_SPAN_DAYS[goal.period];
  const elapsed = span > 0 ? ((span - daysLeft) / span) * FULL_PERCENT : 0;

  return {
    daysLeft,
    isOverdue: daysLeft < 0,
    isToday: daysLeft === 0,
    elapsedPercent: clampPercent(elapsed),
  };
};

export const paceOf = (
  progress: GoalProgressBreakdown,
  deadline: GoalDeadline | undefined
): GoalPace => {
  if (!deadline || deadline.isOverdue) return GoalPace.Unknown;
  const diff = progress.percent - deadline.elapsedPercent;
  if (diff > PACE_TOLERANCE_PCT) return GoalPace.Ahead;
  if (diff < -PACE_TOLERANCE_PCT) return GoalPace.Behind;
  return GoalPace.OnTrack;
};

export const statusOf = (
  goal: Goal,
  tasksByProject: (projectId: string) => { isCompleted: boolean; subtasks: { isCompleted: boolean }[] }[],
  today?: string
): GoalStatus => {
  const progress = progressOf(goal, tasksByProject);
  const deadline = deadlineOf(goal, today);
  return {
    progress,
    deadline,
    pace: paceOf(progress, deadline),
    isEmpty: !progress.fromMilestones && !progress.fromProjects,
  };
};

export const isDueSoon = (deadline?: GoalDeadline): boolean =>
  deadline !== undefined && !deadline.isOverdue && deadline.daysLeft <= SOON_DAYS;

export const makeMilestone = (title: string, order: number): GoalMilestone => ({
  id: crypto.randomUUID(),
  title: title.trim(),
  isCompleted: false,
  order,
});

export const toggleMilestone = (
  milestones: GoalMilestone[],
  milestoneId: string
): GoalMilestone[] =>
  milestones.map((milestone) =>
    milestone.id === milestoneId
      ? {
          ...milestone,
          isCompleted: !milestone.isCompleted,
          completedAt: milestone.isCompleted ? undefined : new Date().toISOString(),
        }
      : milestone
  );

export const reorderMilestones = (milestones: GoalMilestone[]): GoalMilestone[] =>
  milestones.map((milestone, index) => ({ ...milestone, order: index }));

export const sortGoals = (goals: Goal[], sort: GoalSort, statuses: Map<string, GoalStatus>): Goal[] => {
  const items = [...goals];
  if (sort === GoalSort.Progress) {
    return items.sort(
      (a, b) =>
        (statuses.get(b.id)?.progress.percent ?? 0) - (statuses.get(a.id)?.progress.percent ?? 0)
    );
  }
  if (sort === GoalSort.Deadline) {
    return items.sort((a, b) => {
      const left = a.targetDate ?? '';
      const right = b.targetDate ?? '';
      if (!left && !right) return b.createdAt.localeCompare(a.createdAt);
      if (!left) return 1;
      if (!right) return -1;
      return left.localeCompare(right);
    });
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

// #endregion
