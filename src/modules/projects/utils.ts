import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { ProjectSortMode } from './types';
import type { Project } from './types';

export interface TaskStatusGroups {
  overdue: Task[];
  todo: Task[];
  done: Task[];
}

export const groupTasksByStatus = (tasks: Task[]): TaskStatusGroups => {
  const today = todayDateString();
  const groups: TaskStatusGroups = { overdue: [], todo: [], done: [] };
  for (const task of tasks) {
    if (task.isCompleted) groups.done.push(task);
    else if (task.dueDate && task.dueDate < today) groups.overdue.push(task);
    else groups.todo.push(task);
  }
  return groups;
};

export const groupTasksByProject = (tasks: Task[]): Map<string, Task[]> => {
  const tasksByProject = new Map<string, Task[]>();
  for (const task of tasks) {
    for (const projectId of getTaskProjectIds(task)) {
      const projectTasks = tasksByProject.get(projectId);
      if (projectTasks) projectTasks.push(task);
      else tasksByProject.set(projectId, [task]);
    }
  }
  return tasksByProject;
};

const LAST_POSSIBLE_DATE = '9999-12-31';

export const sortProjects = (
  projects: Project[],
  mode: ProjectSortMode,
  progressOf: (project: Project) => number
): Project[] => {
  const compareBy: Record<Exclude<ProjectSortMode, typeof ProjectSortMode.Manual>, (a: Project, b: Project) => number> = {
    [ProjectSortMode.Name]: (a, b) => a.name.localeCompare(b.name),
    [ProjectSortMode.Deadline]: (a, b) =>
      (a.deadline ?? LAST_POSSIBLE_DATE).localeCompare(b.deadline ?? LAST_POSSIBLE_DATE),
    [ProjectSortMode.Progress]: (a, b) => progressOf(b) - progressOf(a),
    [ProjectSortMode.Newest]: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  if (mode === ProjectSortMode.Manual) return projects;
  return [...projects].sort(compareBy[mode]);
};
