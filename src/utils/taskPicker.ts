import type { Project } from '@/modules/projects/types';
import { getTaskProjectIds, type Task } from '@/modules/tasks/types';
import { todayDateString } from '@/modules/tasks/dateUtils';
import { DUE_KIND_ORDER, TaskDueKind } from '@/types/taskPicker';
import type { BindableTask, BindableTaskOptions } from '@/types/taskPicker';

// #region Internal helpers

// A habit series is offered once — see docs/dev/pomodoro-task-picker.md.
const pickOccurrence = (occurrences: Task[], today: string): Task => {
  const dated = occurrences.filter((task) => task.dueDate);
  const todays = dated.find((task) => task.dueDate === today);
  if (todays) return todays;
  const overdue = dated
    .filter((task) => (task.dueDate ?? '') < today)
    .sort((a, b) => (b.dueDate ?? '').localeCompare(a.dueDate ?? ''));
  if (overdue.length > 0) return overdue[0];
  const upcoming = dated
    .filter((task) => (task.dueDate ?? '') > today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  return upcoming[0] ?? occurrences[0];
};

// #endregion

// #region Public API

export const dueKindOf = (task: Task, today: string): TaskDueKind => {
  if (task.isCompleted) return TaskDueKind.Completed;
  if (!task.dueDate) return TaskDueKind.Unscheduled;
  if (task.dueDate < today) return TaskDueKind.Overdue;
  if (task.dueDate === today) return TaskDueKind.Today;
  return TaskDueKind.Upcoming;
};

export const bindableTasks = (
  tasks: Task[],
  projects: Project[],
  { includeCompleted = false }: BindableTaskOptions = {},
  today = todayDateString()
): BindableTask[] => {
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const bySeries = new Map<string, Task[]>();
  const singles: Task[] = [];

  tasks.forEach((task) => {
    if (task.skipped) return;
    if (task.isCompleted && !includeCompleted) return;
    if (task.seriesId) {
      const group = bySeries.get(task.seriesId);
      if (group) group.push(task);
      else bySeries.set(task.seriesId, [task]);
      return;
    }
    singles.push(task);
  });

  const toEntry = (task: Task, occurrenceCount: number): BindableTask => {
    const project = projectById.get(getTaskProjectIds(task)[0] ?? '');
    return {
      task,
      dueKind: dueKindOf(task, today),
      occurrenceCount,
      projectName: project?.name,
      projectEmoji: project?.emoji,
      projectColor: project?.color,
    };
  };

  const entries = [
    ...singles.map((task) => toEntry(task, 1)),
    ...[...bySeries.values()].map((occurrences) =>
      toEntry(pickOccurrence(occurrences, today), occurrences.length)
    ),
  ];

  return entries.sort((a, b) => {
    const byKind = DUE_KIND_ORDER[a.dueKind] - DUE_KIND_ORDER[b.dueKind];
    if (byKind !== 0) return byKind;
    const byDate = (a.task.dueDate ?? '9999').localeCompare(b.task.dueDate ?? '9999');
    if (byDate !== 0) return byDate;
    return a.task.title.localeCompare(b.task.title);
  });
};

// #endregion
