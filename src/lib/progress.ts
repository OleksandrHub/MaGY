// Shared progress calculation (spec: module-2-projects-team.md).
//
// Progress of a task group = completed tasks ÷ (completed + active tasks).
// One task is one unit regardless of how many subtasks it carries, so a task
// split into ten steps does not outweigh nine whole tasks — see
// docs/dev/progress-counts-tasks.md. Skipped habit occurrences are not work
// that remains, so they leave the count entirely. Used by the Projects module
// (project cards and detail views) and by the Goals module (a goal's progress
// derives from its linked projects).

// #region Types

type ProgressTask = {
  isCompleted: boolean;
  skipped?: boolean;
};

// #endregion

// #region Public API

// Completed and still-active task counts of a group (skipped ones excluded).
export const taskGroupCounts = (tasks: ProgressTask[]): { done: number; active: number } => {
  let done = 0;
  let active = 0;
  tasks.forEach((task) => {
    if (task.isCompleted) done += 1;
    else if (!task.skipped) active += 1;
  });
  return { done, active };
};

// Progress (%) of a group of tasks: completed ÷ (completed + active).
export const taskGroupProgress = (tasks: ProgressTask[]): number => {
  const { done, active } = taskGroupCounts(tasks);
  const total = done + active;
  return total === 0 ? 0 : Math.round((done / total) * 100);
};

// Progress of one project: its tasks' aggregate progress.
export const projectProgress = (tasks: ProgressTask[]): number => taskGroupProgress(tasks);

// Progress of a goal: the average progress of its linked projects, weighted by
// the number of counted tasks in each project (spec: module-7-goals.md).
export const goalProgress = (
  projectIds: string[],
  tasksByProject: (id: string) => ProgressTask[]
): number => {
  if (projectIds.length === 0) return 0;
  let weightedSum = 0;
  let totalWeight = 0;
  projectIds.forEach((projectId) => {
    const { done, active } = taskGroupCounts(tasksByProject(projectId));
    const counted = done + active;
    const percent = counted === 0 ? 0 : Math.round((done / counted) * 100);
    const weight = Math.max(1, counted);
    weightedSum += percent * weight;
    totalWeight += weight;
  });
  return totalWeight === 0 ? 0 : Math.round(weightedSum / totalWeight);
};

// #endregion
