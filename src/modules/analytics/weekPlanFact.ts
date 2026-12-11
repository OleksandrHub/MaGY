import { addDays, parseDateString, toDateString } from '@/modules/tasks/dateUtils';
import { getTaskProjectIds } from '@/modules/tasks/types';
import type { Task } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import { NO_PROJECT_ID } from './types';
import type { DayPlanFact, PlanFact, ProjectPlanFact, WeekPlanFact } from './types';

const DAYS_PER_WEEK = 7;

const plannedMinutesOf = (task: Task): number => {
  const blocks = task.timeBlocks ?? [];
  if (blocks.length > 0) return blocks.reduce((sum, block) => sum + Math.max(0, block.minutes), 0);
  return task.estimatedMinutes ?? 0;
};

const actualMinutesOf = (task: Task): number => {
  const blocks = task.timeBlocks ?? [];
  if (blocks.length === 0) return task.actualMinutes ?? (task.isCompleted ? task.estimatedMinutes ?? 0 : 0);
  return blocks.reduce((sum, block) => {
    const fact = task.blockFacts?.[block.id];
    if (fact) return sum + fact.minutes;
    return sum + (task.isCompleted ? block.minutes : 0);
  }, 0);
};

const addPlanFact = <Entry extends PlanFact>(entry: Entry, task: Task): Entry => ({
  ...entry,
  plannedMinutes: entry.plannedMinutes + plannedMinutesOf(task),
  actualMinutes: entry.actualMinutes + actualMinutesOf(task),
});

const MINUTES_PER_HOUR = 60;

const emptyProjectEntry = (projectId: string, project?: Project): ProjectPlanFact => ({
  projectId,
  project,
  plannedMinutes: 0,
  actualMinutes: 0,
  targetMinutes: Math.round((project?.weeklyTargetHours ?? 0) * MINUTES_PER_HOUR),
});

export const weekDates = (weekStart: string): string[] =>
  Array.from({ length: DAYS_PER_WEEK }, (_, index) => toDateString(addDays(parseDateString(weekStart), index)));

export const weekPlanFact = (tasks: Task[], projects: Project[], weekStart: string): WeekPlanFact => {
  const dates = weekDates(weekStart);
  const inWeek = tasks.filter((task) => !task.skipped && task.dueDate !== undefined && dates.includes(task.dueDate));

  const days = dates.map((date) =>
    inWeek
      .filter((task) => task.dueDate === date)
      .reduce<DayPlanFact>(addPlanFact, { date, plannedMinutes: 0, actualMinutes: 0 })
  );

  const byProject = new Map<string, ProjectPlanFact>(
    projects
      .filter((project) => !project.isArchived && (project.weeklyTargetHours ?? 0) > 0)
      .map((project) => [project.id, emptyProjectEntry(project.id, project)])
  );
  for (const task of inWeek) {
    const projectId = getTaskProjectIds(task)[0] ?? NO_PROJECT_ID;
    const entry =
      byProject.get(projectId) ?? emptyProjectEntry(projectId, projects.find((project) => project.id === projectId));
    byProject.set(projectId, addPlanFact(entry, task));
  }

  const projectRows = [...byProject.values()]
    .filter((row) => row.plannedMinutes > 0 || row.actualMinutes > 0 || row.targetMinutes > 0)
    .sort((a, b) => b.plannedMinutes - a.plannedMinutes);

  const total = days.reduce<PlanFact>(
    (sum, day) => ({
      plannedMinutes: sum.plannedMinutes + day.plannedMinutes,
      actualMinutes: sum.actualMinutes + day.actualMinutes,
    }),
    { plannedMinutes: 0, actualMinutes: 0 }
  );

  return { days, projects: projectRows, total };
};

export const deltaOf = (entry: PlanFact): number => entry.actualMinutes - entry.plannedMinutes;

export const biggestShortfall = (rows: ProjectPlanFact[]): ProjectPlanFact | undefined =>
  [...rows].filter((row) => deltaOf(row) < 0).sort((a, b) => deltaOf(a) - deltaOf(b))[0];

export const biggestUnderplanned = (rows: ProjectPlanFact[]): ProjectPlanFact | undefined =>
  [...rows]
    .filter((row) => row.targetMinutes > row.plannedMinutes)
    .sort((a, b) => b.targetMinutes - b.plannedMinutes - (a.targetMinutes - a.plannedMinutes))[0];

export const biggestOverrun = (rows: ProjectPlanFact[]): ProjectPlanFact | undefined =>
  [...rows].filter((row) => deltaOf(row) > 0).sort((a, b) => deltaOf(b) - deltaOf(a))[0];
