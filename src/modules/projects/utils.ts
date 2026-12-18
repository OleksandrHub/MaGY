import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { todayDateString, toDateString } from '@/modules/tasks/dateUtils';
import { relativeLuminance } from '@/utils/color';
import { ACCENT_EDGE_LUMINANCE, ProjectFilter, ProjectKind, ProjectSortMode } from './types';
import { collapseHabitSeries } from '@/modules/tasks/utils';
import type { Project, ProjectFilterCriteria, ProjectOpenWork } from './types';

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

export const needsAccentOutline = (hex: string): boolean => {
  const luminance = relativeLuminance(hex);
  return luminance < ACCENT_EDGE_LUMINANCE.dark || luminance > ACCENT_EDGE_LUMINANCE.light;
};

const isOpenTask = (task: Task): boolean => !task.isCompleted && !task.skipped && !task.isArchived;

export const withoutDroppedTasks = (tasks: Task[]): Task[] => tasks.filter((task) => task.isCompleted || isOpenTask(task));

export const summarizeOpenWork = (tasks: Task[]): ProjectOpenWork => {
  const today = todayDateString();
  const openTasks = collapseHabitSeries(tasks).filter(isOpenTask);
  const overdueCount = openTasks.filter((task) => task.dueDate !== undefined && task.dueDate < today).length;
  const nextTask = openTasks
    .filter((task) => task.dueDate !== undefined && task.dueDate >= today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))[0];
  return { overdueCount, nextTask };
};

export const isFilteringProjects = ({ query, filter }: ProjectFilterCriteria): boolean =>
  query.trim() !== '' || filter !== ProjectFilter.All;

export const filterProjects = (
  projects: Project[],
  criteria: ProjectFilterCriteria,
  openWorkOf: (project: Project) => ProjectOpenWork | undefined
): Project[] => {
  const normalizedQuery = criteria.query.trim().toLowerCase();
  const matchesFilter: Record<ProjectFilter, (project: Project) => boolean> = {
    [ProjectFilter.All]: () => true,
    [ProjectFilter.Overdue]: (project) => (openWorkOf(project)?.overdueCount ?? 0) > 0,
    [ProjectFilter.WithDeadline]: (project) => project.deadline !== undefined,
  };
  return projects.filter(
    (project) => project.name.toLowerCase().includes(normalizedQuery) && matchesFilter[criteria.filter](project)
  );
};

export const isArea = (project: Project): boolean => project.kind === ProjectKind.Area;

export const countCompletedSince = (tasks: Task[], sinceDate: string): number =>
  tasks.filter(
    (task) => task.isCompleted && task.completedAt !== undefined && toDateString(new Date(task.completedAt)) >= sinceDate
  ).length;
