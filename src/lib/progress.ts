/**
 * Shared progress calculation (spec: module-2-projects-team.md).
 *
 * Progress of a task group = completed items ÷ total items, where each task
 * without subtasks counts as one item and a task with subtasks counts as its
 * subtasks. Used by the Projects module (project cards and detail views) and
 * by the Goals module (a goal's progress derives from its linked projects).
 */

type ProgressTask = {
  isCompleted: boolean;
  subtasks: { isCompleted: boolean }[];
};

/** Progress (%) of a group of tasks: completed items ÷ total items. */
export const taskGroupProgress = (tasks: ProgressTask[]): number => {
  let done = 0;
  let total = 0;
  tasks.forEach((task) => {
    if (task.subtasks.length > 0) {
      total += task.subtasks.length;
      done += task.subtasks.filter((st) => st.isCompleted).length;
    } else {
      total += 1;
      if (task.isCompleted) done += 1;
    }
  });
  return total === 0 ? 0 : Math.round((done / total) * 100);
};

/** Progress of one project: its tasks' aggregate progress. */
export const projectProgress = (tasks: ProgressTask[]): number => taskGroupProgress(tasks);

/**
 * Progress of a goal: the average progress of its linked projects, weighted by
 * the number of tasks in each project (spec: module-7-goals.md).
 */
export const goalProgress = (
  projectIds: string[],
  tasksByProject: (id: string) => ProgressTask[]
): number => {
  if (projectIds.length === 0) return 0;
  let weightedSum = 0;
  let totalWeight = 0;
  projectIds.forEach((projectId) => {
    const projectTasks = tasksByProject(projectId);
    const weight = Math.max(1, projectTasks.length);
    weightedSum += taskGroupProgress(projectTasks) * weight;
    totalWeight += weight;
  });
  return totalWeight === 0 ? 0 : Math.round(weightedSum / totalWeight);
};
