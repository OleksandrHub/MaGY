import { db } from '@/lib/db';
import { addDays, toDateString } from '@/modules/tasks/dateUtils';
import { TaskStatus, getTaskProjectIds, type Task } from '@/modules/tasks/types';
import { hashString } from '@/utils/hash';
import { DriveApiError, createFile, findFile, writeFile } from './driveApi';
import {
  HttpStatus,
  SCHEDULE_FILE_NAME,
  SCHEDULE_FUTURE_DAYS,
  SCHEDULE_PAST_DAYS,
  SCHEDULE_SCHEMA,
  SCHEDULE_STATE_KEY_PREFIX,
  ScheduleTaskState,
  type ScheduleDay,
  type ScheduleExport,
  type ScheduleExportState,
  type ScheduleTask,
} from './types';

const EMPTY_STATE: ScheduleExportState = { fileId: '', hash: '' };

const stateKey = () => `${SCHEDULE_STATE_KEY_PREFIX}${db.name}`;

const readState = (): ScheduleExportState => {
  try {
    const raw = localStorage.getItem(stateKey());
    return raw ? { ...EMPTY_STATE, ...(JSON.parse(raw) as Partial<ScheduleExportState>) } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
};

const saveState = (state: ScheduleExportState) => localStorage.setItem(stateKey(), JSON.stringify(state));

const stateOf = (task: Task): ScheduleTaskState => {
  if (task.skipped) return ScheduleTaskState.Skipped;
  if (task.isCompleted || task.status === TaskStatus.Completed) return ScheduleTaskState.Done;
  return task.status === TaskStatus.InProgress ? ScheduleTaskState.InProgress : ScheduleTaskState.Todo;
};

const byTime = (a: ScheduleTask, b: ScheduleTask) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99');

const toScheduleTask = (task: Task, projectNames: Map<string, string>): ScheduleTask => {
  const project = getTaskProjectIds(task)
    .map((id) => projectNames.get(id))
    .filter(Boolean)
    .join(', ');
  return {
    title: task.title,
    time: task.scheduledTime,
    minutes: task.estimatedMinutes,
    priority: task.priority,
    importance: task.importance,
    state: stateOf(task),
    type: task.type,
    project: project || undefined,
    rest: task.isRest || undefined,
  };
};

const weekdayOf = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });

export const buildScheduleExport = async (): Promise<ScheduleExport> => {
  const [tasks, projects] = await Promise.all([db.tasks.toArray(), db.projects.toArray()]);
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const today = new Date();
  const from = toDateString(addDays(today, -SCHEDULE_PAST_DAYS));
  const to = toDateString(addDays(today, SCHEDULE_FUTURE_DAYS));
  const live = tasks.filter((task) => !task.isArchived);

  const byDate = new Map<string, ScheduleTask[]>();
  live
    .filter((task) => task.dueDate && task.dueDate >= from && task.dueDate <= to)
    .forEach((task) => {
      const date = task.dueDate as string;
      byDate.set(date, [...(byDate.get(date) ?? []), toScheduleTask(task, projectNames)]);
    });

  const days: ScheduleDay[] = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayTasks]) => ({ date, weekday: weekdayOf(date), tasks: dayTasks.sort(byTime) }));

  const unscheduled = live
    .filter((task) => !task.dueDate && stateOf(task) !== ScheduleTaskState.Done)
    .map((task) => toScheduleTask(task, projectNames));

  return { schema: SCHEDULE_SCHEMA, generatedAt: new Date().toISOString(), from, to, days, unscheduled };
};

const contentHash = (schedule: ScheduleExport) => hashString(JSON.stringify({ ...schedule, generatedAt: '' }));

const writeToDrive = async (token: string, content: string): Promise<string> => {
  const state = readState();
  const fileId = state.fileId || (await findFile(token, SCHEDULE_FILE_NAME))?.id;
  if (!fileId) return (await createFile(token, content, SCHEDULE_FILE_NAME)).id;
  try {
    await writeFile(token, fileId, content);
    return fileId;
  } catch (error) {
    if (!(error instanceof DriveApiError) || error.status !== HttpStatus.NotFound) throw error;
    return (await createFile(token, content, SCHEDULE_FILE_NAME)).id;
  }
};

export const exportSchedule = async (token: string): Promise<void> => {
  const schedule = await buildScheduleExport();
  const hash = contentHash(schedule);
  if (hash === readState().hash) return;
  const fileId = await writeToDrive(token, JSON.stringify(schedule, null, 1));
  saveState({ fileId, hash });
};
