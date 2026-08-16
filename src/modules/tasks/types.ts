export type TaskType = 'ONE_TIME' | 'EVENT_TRIGGERED' | 'HABIT';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
/** Lifecycle status used by ONE_TIME tasks: TODO → IN_PROGRESS → COMPLETED. */
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';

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
  projectId?: string;
  /** ISO date string YYYY-MM-DD. If undefined, the task goes to «Unscheduled». */
  dueDate?: string;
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
  isCompleted: boolean;
  subtasks: Subtask[];
  postponeCount: number;
  createdAt: string;
}
