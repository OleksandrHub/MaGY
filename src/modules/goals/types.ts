import type { Goal, GoalMilestone, GoalPeriod } from '@/types';
import type { Project } from '@/modules/projects/types';

// #region Types

export type GoalUpdates = Partial<
  Pick<Goal, 'title' | 'period' | 'targetDate' | 'projectIds' | 'milestones' | 'why'>
>;

export type GoalPace = (typeof GoalPace)[keyof typeof GoalPace];

export type GoalSort = (typeof GoalSort)[keyof typeof GoalSort];

export interface GoalPeriodOption {
  value: GoalPeriod;
  emoji: string;
  labelKey: string;
}

export interface GoalProgressBreakdown {
  percent: number;
  fromMilestones: boolean;
  fromProjects: boolean;
  doneMilestones: number;
  totalMilestones: number;
}

export interface GoalDeadline {
  daysLeft: number;
  isOverdue: boolean;
  isToday: boolean;
  elapsedPercent: number;
}

export interface GoalStatus {
  progress: GoalProgressBreakdown;
  deadline?: GoalDeadline;
  pace: GoalPace;
  isEmpty: boolean;
}

// #endregion

// #region Props

export interface GoalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal;
}

export interface GoalCardProps {
  goal: Goal;
  projects: Project[];
  status: GoalStatus;
  communityEnabled: boolean;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onShare: (goal: Goal) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
}

export interface MilestoneListProps {
  milestones: GoalMilestone[];
  onToggle: (milestoneId: string) => void;
  onAdd: (title: string) => void;
}

export interface MilestoneRowProps {
  milestone: GoalMilestone;
  onToggle: (milestoneId: string) => void;
}

export interface MilestoneEditorProps {
  milestones: GoalMilestone[];
  onChange: (milestones: GoalMilestone[]) => void;
}

export interface GoalProgressBarProps {
  status: GoalStatus;
  accent: string;
}

export interface GoalBadgesProps {
  goal: Goal;
  status: GoalStatus;
  accent: string;
}

export interface DeleteGoalDialogProps {
  goal?: Goal;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface GoalSortSwitchProps {
  value: GoalSort;
  onChange: (sort: GoalSort) => void;
}

// #endregion

// #region Constants

export const GoalPace = {
  Ahead: 'ahead',
  OnTrack: 'on-track',
  Behind: 'behind',
  Unknown: 'unknown',
} as const;

export const GoalSort = {
  Deadline: 'deadline',
  Progress: 'progress',
  Created: 'created',
} as const;

export const GOAL_SORTS = [GoalSort.Deadline, GoalSort.Progress, GoalSort.Created] as const;

export const GOAL_SORT_LABEL_KEY: Record<GoalSort, string> = {
  [GoalSort.Deadline]: 'goals.sort.deadline',
  [GoalSort.Progress]: 'goals.sort.progress',
  [GoalSort.Created]: 'goals.sort.created',
};

export const GOAL_PERIODS: GoalPeriodOption[] = [
  { value: 'YEAR', emoji: '🎯', labelKey: 'goals.period.year' },
  { value: 'QUARTER', emoji: '🗓️', labelKey: 'goals.period.quarter' },
  { value: 'MONTH', emoji: '🌙', labelKey: 'goals.period.month' },
];

export const PERIOD_SPAN_DAYS: Record<GoalPeriod, number> = {
  YEAR: 365,
  QUARTER: 91,
  MONTH: 30,
};

export const DEFAULT_PERIOD: GoalPeriod = 'QUARTER';

export const DEFAULT_GOAL_EMOJI = '🎯';

export const DEFAULT_ACCENT = '#BF7CE8';

export const PACE_TOLERANCE_PCT = 10;

export const SOON_DAYS = 7;

export const FULL_PERCENT = 100;

export const CARD_CLASS =
  'bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden transition-colors';

export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';

export const CHIP_CLASS = 'text-[11px] text-magy-muted bg-magy-surface-2 px-2 py-0.5 rounded-full';

export const MILESTONE_PREVIEW_COUNT = 4;

export const MAX_MILESTONE_TITLE = 120;

// #endregion
