export type TaskType = 'ONE_TIME' | 'EVENT_TRIGGERED' | 'HABIT';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
/** Lifecycle status used by ONE_TIME tasks: TODO → IN_PROGRESS → COMPLETED. */
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';

/** A single actual-time entry (from the Pomodoro timer or entered manually). */
export interface TimeLogEntry {
  minutes: number;
  /** ISO date-time when the time was logged. */
  at: string;
}

export type HabitFormulaType = 'EVERY_N_DAYS' | 'PROGRESSIVE_2N' | 'WEEKDAYS' | 'MONTHLY';

export interface HabitRule {
  formulaType: HabitFormulaType;
  /** X in n + X (e.g. 3 days). Used by EVERY_N_DAYS. */
  intervalValue?: number;
  /** [1, 3, 5] for Mon, Wed, Fri (1 = Monday ... 7 = Sunday). */
  selectedWeekdays?: number[];
  /** 1-31 for monthly habits. */
  dayOfMonth?: number;
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
  order: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  priority: TaskPriority;
  /**
   * Primary project id (first of `projectIds`). Kept for backwards
   * compatibility with legacy data and simple reads; `projectIds` is canonical.
   * @deprecated prefer getTaskProjectIds
   */
  projectId?: string;
  /** Every project this task belongs to (a task may live in several projects). */
  projectIds?: string[];
  /** ISO date string YYYY-MM-DD. If undefined, the task goes to «Unscheduled». */
  dueDate?: string;
  /** Time-blocking slot (HH:mm) used by the Calendar week/day views. */
  scheduledTime?: string;
  /** ISO date (YYYY-MM-DD) when the task was last completed — calendar retrospective. */
  completedAt?: string;
  /** True when a habit occurrence was skipped instead of completed (no streak impact). */
  skipped?: boolean;
  /** ISO date (YYYY-MM-DD) the occurrence was skipped on. */
  skippedAt?: string;
  /** Groups all occurrences of one habit; each date is an independent task with its own subtasks. */
  seriesId?: string;
  /** Recurrence rule for HABIT tasks. */
  habitRule?: HabitRule;
  /** Completion counter (needed by the progressive 2n formula). */
  completionCount?: number;
  /** Consecutive-days counter shown on habit cards (🔥). */
  streak?: number;
  /** Date (YYYY-MM-DD) the habit was last completed, for streak continuity. */
  lastCompletedDate?: string;
  /** True once the user dismissed the decompose suggestion for this task. */
  decomposeHintDismissed?: boolean;
  /** Lifecycle status for ONE_TIME tasks; other types rely on isCompleted. */
  status?: TaskStatus;
  /** Estimated time for the task (minutes) — for Time Budgeting / Analytics. */
  estimatedMinutes?: number;
  /** Actual time spent (minutes) — from the Pomodoro timer or entered manually. */
  actualMinutes?: number;
  /** Time-spent history (filled in by the Pomodoro timer). */
  timeLog?: TimeLogEntry[];
  /** Assigned user (team collaboration) — uid of the assignee. */
  assigneeUid?: string;
  /** Denormalized display name of the assignee (for offline/local rendering). */
  assigneeName?: string;
  isCompleted: boolean;
  subtasks: Subtask[];
  postponeCount: number;
  createdAt: string;
}

/**
 * Returns the ids of every project a task belongs to.
 * Falls back to the legacy single `projectId` when `projectIds` is not set
 * (e.g. data written before multi-project support).
 */
export const getTaskProjectIds = (task: Pick<Task, 'projectId' | 'projectIds'>): string[] => {
  if (task.projectIds && task.projectIds.length > 0) return task.projectIds;
  return task.projectId ? [task.projectId] : [];
};

/**
 * Normalizes a list of project ids into the canonical fields a task stores:
 * `projectIds` (all of them, deduplicated) plus the legacy `projectId` mirror
 * (the first one) so older reads keep working.
 */
export const withTaskProjects = (projectIds?: string[]): Pick<Task, 'projectId' | 'projectIds'> => {
  const ids = [...new Set((projectIds ?? []).filter((id): id is string => Boolean(id)))];
  return { projectIds: ids, projectId: ids[0] };
};

// #region Dialog types

export type TaskDialogKind = (typeof TaskDialogKind)[keyof typeof TaskDialogKind];

export interface TaskDialogState {
  kind: TaskDialogKind | null;
  task: Task | null;
  open: (kind: TaskDialogKind, task: Task) => void;
  close: () => void;
}

/** Which task dialog the single dialog host should render. */
export const TaskDialogKind = {
  Edit: 'edit',
  Delete: 'delete',
  EventComplete: 'eventComplete',
  Share: 'share',
} as const;

// #endregion
