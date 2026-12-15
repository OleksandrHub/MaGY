import type { Importance } from './importance';
export type TaskType = 'ONE_TIME' | 'EVENT_TRIGGERED' | 'HABIT';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

// Lifecycle status used by ONE_TIME tasks: Todo → InProgress → Completed.
export const TaskStatus = {
  Todo: 'TODO',
  InProgress: 'IN_PROGRESS',
  Completed: 'COMPLETED',
} as const;

// A single actual-time entry (from the Pomodoro timer or entered manually).
export interface TimeLogEntry {
  minutes: number;
  // ISO date-time when the time was logged.
  at: string;
}

export interface TimeBlock {
  id: string;
  start: string;
  minutes: number;
  isBreak?: boolean;
}

export type HabitFormulaType = 'EVERY_N_DAYS' | 'PROGRESSIVE_2N' | 'WEEKDAYS' | 'MONTHLY';

export interface HabitRule {
  formulaType: HabitFormulaType;
  // X in n + X (e.g. 3 days). Used by EVERY_N_DAYS.
  intervalValue?: number;
  // [1, 3, 5] for Mon, Wed, Fri (1 = Monday ... 7 = Sunday).
  selectedWeekdays?: number[];
  // 1-31 for monthly habits.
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
  // Primary project id (first of `projectIds`). Kept for backwards
  // compatibility with legacy data and simple reads; `projectIds` is canonical.
  // @deprecated prefer getTaskProjectIds
  projectId?: string;
  // Every project this task belongs to (a task may live in several projects).
  projectIds?: string[];
  // ISO date string YYYY-MM-DD. If undefined, the task goes to «Unscheduled».
  dueDate?: string;
  // Time-blocking slot (HH:mm) used by the Calendar week/day views.
  scheduledTime?: string;
  // ISO date (YYYY-MM-DD) when the task was last completed — calendar retrospective.
  completedAt?: string;
  // True when a habit occurrence was skipped instead of completed (no streak impact).
  skipped?: boolean;
  // ISO date (YYYY-MM-DD) the occurrence was skipped on.
  skippedAt?: string;
  // Groups all occurrences of one habit; each date is an independent task with its own subtasks.
  seriesId?: string;
  // Recurrence rule for HABIT tasks.
  habitRule?: HabitRule;
  // Completion counter (needed by the progressive 2n formula).
  completionCount?: number;
  // Consecutive-days counter shown on habit cards (🔥).
  streak?: number;
  // Date (YYYY-MM-DD) the habit was last completed, for streak continuity.
  lastCompletedDate?: string;
  // True once the user dismissed the decompose suggestion for this task.
  decomposeHintDismissed?: boolean;
  // Archived tasks are hidden from every filter except «Archive» and are never deleted.
  isArchived?: boolean;
  // ISO date-time the task was archived.
  archivedAt?: string;
  // Lifecycle status for ONE_TIME tasks; other types rely on isCompleted.
  status?: TaskStatus;
  // Estimated time for the task (minutes) — for Time Budgeting / Analytics.
  estimatedMinutes?: number;
  // Rest, not work: left out of the day's work load, like a rest target in the schedule.
  isRest?: boolean;
  // Actual time spent (minutes) — from the Pomodoro timer or entered manually.
  actualMinutes?: number;
  // Time-spent history (filled in by the Pomodoro timer).
  timeLog?: TimeLogEntry[];
  timeBlocks?: TimeBlock[];
  importance?: 0 | 1 | 2 | 3 | 4 | 5;
  blockFacts?: Record<string, BlockFact>;
  progressLog?: TaskTimeContribution[];
  // Assigned user (team collaboration) — uid of the assignee.
  assigneeUid?: string;
  // Denormalized display name of the assignee (for offline/local rendering).
  assigneeName?: string;
  isCompleted: boolean;
  subtasks: Subtask[];
  postponeCount: number;
  createdAt: string;
}

// Returns the ids of every project a task belongs to.
// Falls back to the legacy single `projectId` when `projectIds` is not set
// (e.g. data written before multi-project support).
export const getTaskProjectIds = (task: Pick<Task, 'projectId' | 'projectIds'>): string[] => {
  if (task.projectIds && task.projectIds.length > 0) return task.projectIds;
  return task.projectId ? [task.projectId] : [];
};

// Normalizes a list of project ids into the canonical fields a task stores:
// `projectIds` (all of them, deduplicated) plus the legacy `projectId` mirror
// (the first one) so older reads keep working.
export const withTaskProjects = (projectIds?: string[]): Pick<Task, 'projectId' | 'projectIds'> => {
  const ids = [...new Set((projectIds ?? []).filter((id): id is string => Boolean(id)))];
  return { projectIds: ids, projectId: ids[0] };
};

// #region Day capacity

export type BlockFactStatus = (typeof BlockFactStatus)[keyof typeof BlockFactStatus];

export const BlockFactStatus = {
  AsPlanned: 'asPlanned',
  Changed: 'changed',
  Missed: 'missed',
  Skipped: 'skipped',
} as const;

export interface BlockFact {
  status: BlockFactStatus;
  start: string;
  minutes: number;
}

export interface TaskTimeContribution {
  date: string;
  plannedMinutes: number;
  actualMinutes: number;
}

export interface FactCheckRow {
  id: string;
  start: string;
  end: string;
}

export interface PendingBlockCheck {
  task: Task;
  block: TimeBlock;
}

export interface PlannedBlock {
  taskId: string;
  title: string;
  blockId: string;
  start: string;
  end: string;
  minutes: number;
  isBreak?: boolean;
  isRest?: boolean;
}

export interface DayPlan {
  rows: PlannedBlock[];
  workRows: PlannedBlock[];
  total: number;
  unassigned: number;
  overlaps: string[];
}

export interface WorkStretch {
  start: string;
  end: string;
  minutes: number;
}

export interface TimeBlocksFieldProps {
  blocks: TimeBlock[];
  onChange: (blocks: TimeBlock[]) => void;
  estimatedMinutes?: number;
}

// #endregion

// #region List filtering and sorting

export type TaskFilter = (typeof TaskFilter)[keyof typeof TaskFilter];

export type TaskSort = (typeof TaskSort)[keyof typeof TaskSort];

export const TaskFilter = {
  All: 'all',
  Active: 'active',
  Completed: 'completed',
  TodayOverdue: 'today-overdue',
  Unscheduled: 'unscheduled',
  Archived: 'archived',
} as const;

export const TaskSort = {
  Created: 'created',
  DueDate: 'dueDate',
  Priority: 'priority',
  Alphabetical: 'alphabetical',
} as const;

export const TASK_FILTERS: { value: TaskFilter; labelKey: string }[] = [
  { value: TaskFilter.All, labelKey: 'tasks.filter.all' },
  { value: TaskFilter.Active, labelKey: 'tasks.filter.active' },
  { value: TaskFilter.Completed, labelKey: 'tasks.filter.completed' },
  { value: TaskFilter.TodayOverdue, labelKey: 'tasks.filter.todayOverdue' },
  { value: TaskFilter.Unscheduled, labelKey: 'tasks.filter.unscheduled' },
  { value: TaskFilter.Archived, labelKey: 'tasks.filter.archived' },
];

export const PRIMARY_TASK_FILTERS: { value: TaskFilter; labelKey: string }[] = [
  { value: TaskFilter.TodayOverdue, labelKey: 'tasks.tab.today' },
  { value: TaskFilter.All, labelKey: 'tasks.filter.all' },
  { value: TaskFilter.Archived, labelKey: 'tasks.filter.archived' },
];

export const SECONDARY_TASK_FILTERS: { value: TaskFilter; labelKey: string }[] = [
  { value: TaskFilter.Active, labelKey: 'tasks.filter.active' },
  { value: TaskFilter.Completed, labelKey: 'tasks.filter.completed' },
  { value: TaskFilter.Unscheduled, labelKey: 'tasks.filter.unscheduled' },
];

export const TASK_SORTS: { value: TaskSort; labelKey: string }[] = [
  { value: TaskSort.Created, labelKey: 'tasks.sort.created' },
  { value: TaskSort.Alphabetical, labelKey: 'tasks.sort.alphabetical' },
  { value: TaskSort.DueDate, labelKey: 'tasks.sort.dueDate' },
  { value: TaskSort.Priority, labelKey: 'tasks.sort.priority' },
];

export const PRIORITY_RANK: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export const ALL_PROJECTS = 'all';

export const TIPS: string[] = ['tasks.tip', 'tasks.tip2', 'tasks.tip3'];

export interface TaskListActionsProps {
  filter: TaskFilter;
  visibleTasks: Task[];
}

export interface ExtendHabitsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (endDate: string) => void;
  descriptionKey?: string;
}

export interface ArchiveAllDialogProps {
  open: boolean;
  count: number;
  onConfirm: () => void;
  onCancel: () => void;
}

// #endregion

// #region Dialog types

export type TaskDialogKind = (typeof TaskDialogKind)[keyof typeof TaskDialogKind];

export interface TaskDialogState {
  kind: TaskDialogKind | null;
  task: Task | null;
  open: (kind: TaskDialogKind, task: Task) => void;
  close: () => void;
}

// Which task dialog the single dialog host should render.
export const TaskDialogKind = {
  Edit: 'edit',
  Delete: 'delete',
  EventComplete: 'eventComplete',
  Share: 'share',
} as const;

// #endregion

export interface TodayEntry {
  task: Task;
  start?: string;
  end?: string;
  ranges?: string[];
  totalMinutes?: number;
  minutes: number;
}

export interface TodayBoardData {
  current?: TodayEntry;
  upcoming: TodayEntry[];
  done: TodayEntry[];
  overdue: Task[];
}

export const TaskGroupKey = {
  Overdue: 'overdue',
  Today: 'today',
  Tomorrow: 'tomorrow',
  Later: 'later',
  Unscheduled: 'unscheduled',
  Done: 'done',
  Archived: 'archived',
} as const;

export type TaskGroupKey = (typeof TaskGroupKey)[keyof typeof TaskGroupKey];

export interface TaskGroup {
  key: TaskGroupKey;
  tasks: Task[];
}

export const TASK_GROUP_LABEL_KEY: Record<TaskGroupKey, string> = {
  [TaskGroupKey.Overdue]: 'tasks.group.overdue',
  [TaskGroupKey.Today]: 'tasks.group.today',
  [TaskGroupKey.Tomorrow]: 'tasks.group.tomorrow',
  [TaskGroupKey.Later]: 'tasks.group.later',
  [TaskGroupKey.Unscheduled]: 'tasks.group.unscheduled',
  [TaskGroupKey.Done]: 'tasks.group.done',
  [TaskGroupKey.Archived]: 'tasks.group.archived',
};

export const MAIN_TASK_GROUPS: readonly TaskGroupKey[] = [
  TaskGroupKey.Overdue,
  TaskGroupKey.Today,
  TaskGroupKey.Tomorrow,
  TaskGroupKey.Later,
  TaskGroupKey.Archived,
];

export const SIDE_TASK_GROUPS: readonly TaskGroupKey[] = [TaskGroupKey.Unscheduled, TaskGroupKey.Done];

export const EditScope = {
  One: 'ONE',
  Series: 'SERIES',
} as const;

export type EditScope = (typeof EditScope)[keyof typeof EditScope];

export const EDIT_SCOPES: { value: EditScope; labelKey: string }[] = [
  { value: EditScope.One, labelKey: 'edit.scopeOne' },
  { value: EditScope.Series, labelKey: 'edit.scopeSeries' },
];

export interface EditTaskDraft {
  title: string;
  description: string;
  projectIds: string[];
  importance: Importance;
  dueDate?: string;
  timeBlocks: TimeBlock[];
  estimatedMinutes?: number;
  habitRule?: HabitRule;
  subtasks: Subtask[];
  assigneeUid?: string;
  isRest: boolean;
  scope: EditScope;
}

export type UpdateEditTaskDraft = (patch: Partial<EditTaskDraft>) => void;

export const TASK_TYPES: { value: TaskType; labelKey: string }[] = [
  { value: 'ONE_TIME', labelKey: 'create.type.oneTime' },
  { value: 'EVENT_TRIGGERED', labelKey: 'create.type.event' },
  { value: 'HABIT', labelKey: 'create.type.habit' },
];

export interface CreateTaskDraft {
  title: string;
  type: TaskType;
  importance: Importance;
  subtasks: Subtask[];
  dueDate?: string;
  habitRule?: HabitRule;
  projectIds: string[];
  estimatedMinutes?: number;
  timeBlocks: TimeBlock[];
  isRest: boolean;
}

export type UpdateCreateTaskDraft = (patch: Partial<CreateTaskDraft>) => void;
