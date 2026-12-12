import { addDays, parseDateString, toDateString } from '@/modules/tasks/dateUtils';
import { getTaskProjectIds } from '@/modules/tasks/types';
import type { Task, TaskTimeContribution } from '@/modules/tasks/types';
import { timeContributionsOf } from '@/modules/tasks/timeAccounting';
import { scheduledKeysOn, slotWorkMinutes, taskKeyOf } from '@/modules/planner/slotQueries';
import type { Slot } from '@/modules/planner/types';
import type { Project } from '@/modules/projects/types';
import { NO_PROJECT_ID } from './types';
import type { DayPlanFact, PlanFact, ProjectPlanFact, WeekPlanFact } from './types';

const DAYS_PER_WEEK = 7;

const addContribution = <Entry extends PlanFact>(entry: Entry, contribution: TaskTimeContribution): Entry => ({
  ...entry,
  plannedMinutes: entry.plannedMinutes + contribution.plannedMinutes,
  actualMinutes: entry.actualMinutes + contribution.actualMinutes,
});

const emptyProjectEntry = (projectId: string, project?: Project): ProjectPlanFact => ({
  projectId,
  project,
  plannedMinutes: 0,
  actualMinutes: 0,
});

export const weekDates = (weekStart: string): string[] =>
  Array.from({ length: DAYS_PER_WEEK }, (_, index) => toDateString(addDays(parseDateString(weekStart), index)));

export const weekPlanFact = (tasks: Task[], projects: Project[], weekStart: string, slots: Slot[] = []): WeekPlanFact => {
  const dates = weekDates(weekStart);
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const scheduledByDate = new Map(dates.map((date) => [date, scheduledKeysOn(slots, tasks, date)]));
  const taskContributions = tasks
    .filter((task) => !task.skipped)
    .flatMap((task) => timeContributionsOf(task).map((contribution) => ({ task, contribution })))
    .filter(({ task, contribution }) => dates.includes(contribution.date) && !scheduledByDate.get(contribution.date)?.has(taskKeyOf(task)));
  const slotContributions = slots
    .filter((slot) => dates.includes(slot.date) && tasksById.has(slot.taskId))
    .map((slot) => {
      const task = tasksById.get(slot.taskId) as Task;
      const plannedMinutes = slotWorkMinutes(slot);
      const actualMinutes = slot.fact ? slot.fact.minutes : task.isCompleted ? plannedMinutes : 0;
      return { task, contribution: { date: slot.date, plannedMinutes, actualMinutes } };
    });
  const contributions = [...taskContributions, ...slotContributions];

  const days = dates.map((date) =>
    contributions
      .filter(({ contribution }) => contribution.date === date)
      .reduce<DayPlanFact>((day, { contribution }) => addContribution(day, contribution), {
        date,
        plannedMinutes: 0,
        actualMinutes: 0,
      })
  );

  const byProject = new Map<string, ProjectPlanFact>();
  for (const { task, contribution } of contributions) {
    const projectId = getTaskProjectIds(task)[0] ?? NO_PROJECT_ID;
    const entry =
      byProject.get(projectId) ?? emptyProjectEntry(projectId, projects.find((project) => project.id === projectId));
    byProject.set(projectId, addContribution(entry, contribution));
  }

  const projectRows = [...byProject.values()]
    .filter((row) => row.plannedMinutes > 0 || row.actualMinutes > 0)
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

export const biggestOverrun = (rows: ProjectPlanFact[]): ProjectPlanFact | undefined =>
  [...rows].filter((row) => deltaOf(row) > 0).sort((a, b) => deltaOf(b) - deltaOf(a))[0];
