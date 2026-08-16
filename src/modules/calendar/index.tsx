import React, { useMemo, useState } from 'react';
import type { Task } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore, PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, addDays, todayDateString } from '../tasks/dateUtils';
import { CreateTaskModal } from '../tasks/components/CreateTaskModal';
import { EditTaskModal } from '../tasks/components/EditTaskModal';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, PencilIcon } from 'lucide-react';
import {
  HOURS,
  WEEKDAY_KEYS,
  monthCells,
  weekDays,
  addMonths,
  dayIndexOf,
  formatMonthLabel,
  formatDayLabel,
  parseTime,
} from './calendarUtils';

type CalendarView = 'month' | 'week' | 'day';
type RetroFilter = 'all' | 'completed' | 'habits';

const VIEW_KEYS: Record<CalendarView, string> = {
  month: 'calendar.view.month',
  week: 'calendar.view.week',
  day: 'calendar.view.day',
};

const FILTER_KEYS: Record<RetroFilter, string> = {
  all: 'calendar.filter.all',
  completed: 'calendar.filter.archive',
  habits: 'calendar.filter.habits',
};

/** Color of a task block: project color when bound, accent color otherwise. */
const taskColorHex = (task: Task, projectsById: Map<string, { color: keyof typeof PROJECT_COLOR_HEX }>): string => {
  const project = task.projectId ? projectsById.get(task.projectId) : undefined;
  return project ? PROJECT_COLOR_HEX[project.color] : '#BF7CE8';
};

/**
 * A compact colored task chip used in month cells and week/day strips.
 * Clicking a chip opens the edit modal for that exact occurrence, so each
 * date of a habit series keeps its own subtasks.
 */
const TaskChip: React.FC<{
  task: Task;
  colorHex: string;
  onDragStart: (e: React.DragEvent) => void;
  onEdit: (task: Task) => void;
}> = ({ task, colorHex, onDragStart, onEdit }) => (
  <div
    draggable
    onDragStart={onDragStart}
    onClick={() => onEdit(task)}
    title={task.title}
    className={`group flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] leading-tight truncate cursor-pointer active:cursor-grabbing select-none border-l-2 hover:brightness-125 transition-[filter] ${
      task.isCompleted ? 'opacity-50' : ''
    }`}
    style={{ borderColor: colorHex, backgroundColor: `${colorHex}1A` }}
  >
    {task.isCompleted && <span>✓</span>}
    <span className={`truncate ${task.isCompleted ? 'line-through' : ''}`}>{task.title}</span>
    <PencilIcon className="size-3 opacity-0 group-hover:opacity-70 shrink-0" />
  </div>
);

export const CalendarModule: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const moveTaskDate = useTaskStore((state) => state.moveTaskDate);
  const projects = useProjectStore((state) => state.projects);
  const [view, setView] = useState<CalendarView>('month');
  const [filter, setFilter] = useState<RetroFilter>('all');
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState<string | undefined>(undefined);
  /** Task whose edit modal is open (from a chip click — per-date editing). */
  const [editTask, setEditTask] = useState<Task | null>(null);
  /** Task id being dragged across the calendar. */
  const draggedTaskId = React.useRef<string | null>(null);

  const today = todayDateString();
  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  /**
   * Tasks grouped by day, then filtered by the retrospective filter.
   * Completed tasks stay on their due date (history visible where the user
   * scheduled them); tasks without a due date fall back to the completion
   * date. Habit series stay visible on every future occurrence.
   */
  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const key = task.dueDate ?? (task.isCompleted ? task.completedAt : undefined);
      if (!key) continue;
      if (filter === 'completed' && !task.isCompleted) continue;
      if (filter === 'habits' && task.type !== 'HABIT') continue;
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    return map;
  }, [tasks, filter]);

  const tasksForDate = (date: Date): Task[] => tasksByDate.get(toDateString(date)) ?? [];

  /** Handles dropping a dragged task onto a specific day (and optional hour). */
  const handleDrop = (e: React.DragEvent, targetDate: Date, hour?: number) => {
    e.preventDefault();
    const taskId = draggedTaskId.current;
    draggedTaskId.current = null;
    if (!taskId) return;
    const time = hour !== undefined ? `${String(hour).padStart(2, '0')}:00` : undefined;
    moveTaskDate(taskId, toDateString(targetDate), time);
  };

  const onDragStart = (e: React.DragEvent, taskId: string) => {
    draggedTaskId.current = taskId;
    e.dataTransfer.effectAllowed = 'move';
  };

  const openCreateOn = (date?: Date) => {
    setCreateDate(date ? toDateString(date) : undefined);
    setCreateOpen(true);
  };

  /** Month grid: 6 rows × 7 columns. */
  const cells = useMemo(() => monthCells(anchor), [anchor]);
  const currentMonth = anchor.getMonth();

  /** Week / day views share the hour grid; day = single column. */
  const days = useMemo(() => (view === 'week' ? weekDays(anchor) : [anchor]), [view, anchor]);

  const goPrev = () => {
    if (view === 'month') setAnchor(addMonths(anchor, -1));
    else setAnchor(addDays(anchor, view === 'week' ? -7 : -1));
  };
  const goNext = () => {
    if (view === 'month') setAnchor(addMonths(anchor, 1));
    else setAnchor(addDays(anchor, view === 'week' ? 7 : 1));
  };
  const goToday = () => setAnchor(new Date());

  return (
    <div className="font-body">
      {/* Header: title, view switcher, filter, navigation */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('calendar.title')}</h2>

        <div className="flex rounded-lg overflow-hidden border border-magy-border">
          {(Object.keys(VIEW_KEYS) as CalendarView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 text-sm font-bold transition-colors cursor-pointer ${
                view === v ? 'bg-magy-lime-primary! text-magy-dark-bg!' : 'bg-magy-surface text-magy-muted hover:text-magy-text'
              }`}
            >
              {t(VIEW_KEYS[v])}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={goPrev} aria-label={t('calendar.prev')} className="text-magy-muted hover:text-magy-lime-text">
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-32 text-center text-sm font-bold text-magy-text">{formatMonthLabel(anchor)}</span>
          <Button variant="ghost" size="icon-sm" onClick={goNext} aria-label={t('calendar.next')} className="text-magy-muted hover:text-magy-lime-text">
            <ChevronRightIcon />
          </Button>
          <Button variant="ghost" size="sm" onClick={goToday} className="ml-1 text-magy-teal-text! hover:bg-magy-surface-hover">
            {t('calendar.today')}
          </Button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex rounded-lg overflow-hidden border border-magy-border">
            {(Object.keys(FILTER_KEYS) as RetroFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  filter === f ? 'bg-magy-violet-primary! text-magy-dark-bg!' : 'bg-magy-surface text-magy-muted hover:text-magy-text'
                }`}
              >
                {t(FILTER_KEYS[f])}
              </button>
            ))}
          </div>
          <Button
            onClick={() => openCreateOn(undefined)}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <PlusIcon /> {t('calendar.addTask')}
          </Button>
        </div>
      </div>

      {/* ------------------------- MONTH VIEW ------------------------- */}
      {view === 'month' && (
        <div className="bg-magy-surface border border-magy-border rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-magy-border">
            {WEEKDAY_KEYS.map((key) => (
              <div key={key} className="py-2 text-center text-xs font-bold text-magy-muted">
                {t(key)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((date) => {
              const key = toDateString(date);
              const dayTasks = tasksForDate(date);
              const inMonth = date.getMonth() === currentMonth;
              const isToday = key === today;
              return (
                <div
                  key={key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(e) => handleDrop(e, date)}
                  className={`min-h-24 p-1.5 border-b border-r border-magy-border/60 transition-colors ${
                    inMonth ? 'bg-magy-surface' : 'bg-magy-surface/40'
                  } hover:bg-magy-surface-hover/50`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <button
                      type="button"
                      onClick={() => openCreateOn(date)}
                      aria-label={t('calendar.addOnDay', { day: formatDayLabel(date) })}
                      className={`text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center cursor-pointer transition-colors ${
                        isToday
                          ? 'bg-magy-lime-primary! text-magy-dark-bg!'
                          : 'text-magy-muted hover:text-magy-text hover:bg-magy-surface-hover'
                      }`}
                    >
                      {date.getDate()}
                    </button>
                    {dayTasks.length > 0 && (
                      <span className="text-[10px] text-magy-muted">{dayTasks.length}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {dayTasks.slice(0, 4).map((task) => (
                      <TaskChip key={task.id} task={task} colorHex={taskColorHex(task, projectsById)} onDragStart={(e) => onDragStart(e, task.id)} onEdit={setEditTask} />
                    ))}
                    {dayTasks.length > 4 && (
                      <span className="text-[10px] text-magy-violet-secondary-text pl-1">
                        +{dayTasks.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --------------------- WEEK / DAY VIEWS ---------------------- */}
      {view !== 'month' && (
        <div className="bg-magy-surface border border-magy-border rounded-xl overflow-hidden">
          {/* Day headers */}
          <div className="grid border-b border-magy-border" style={{ gridTemplateColumns: `4rem repeat(${days.length}, 1fr)` }}>
            <div />
            {days.map((date) => {
              const key = toDateString(date);
              const isToday = key === today;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => openCreateOn(date)}
                  className={`flex flex-col items-center py-2 cursor-pointer border-l border-magy-border/60 ${
                    isToday ? 'bg-magy-lime-primary/10' : 'hover:bg-magy-surface-hover/50'
                  }`}
                >
                  <span className="text-[10px] uppercase text-magy-muted">{t(WEEKDAY_KEYS[dayIndexOf(date)])}</span>
                  <span className={`text-sm font-bold ${isToday ? 'text-magy-lime-text' : 'text-magy-text'}`}>
                    {date.getDate()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Hour grid */}
          <div className="overflow-y-auto max-h-[60vh]">
            <div className="grid" style={{ gridTemplateColumns: `4rem repeat(${days.length}, 1fr)` }}>
              {HOURS.map((hour) => (
                <React.Fragment key={hour}>
                  <div className="h-12 flex items-start justify-end pr-2 pt-1 text-[10px] text-magy-muted border-r border-magy-border/60">
                    {String(hour).padStart(2, '0')}:00
                  </div>
                  {days.map((date) => {
                    const key = toDateString(date);
                    const dayTasks = tasksForDate(date);
                    /** Tasks whose scheduledTime falls in this hour. */
                    const slotTasks = dayTasks.filter((task) => parseTime(task.scheduledTime) === hour);
                    return (
                      <div
                        key={`${key}-${hour}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(e) => handleDrop(e, date, hour)}
                        className="h-12 border-l border-b border-magy-border/60 p-0.5 flex flex-col gap-0.5 overflow-hidden hover:bg-magy-surface-hover/40"
                      >
                        {slotTasks.map((task) => (
                          <TaskChip key={task.id} task={task} colorHex={taskColorHex(task, projectsById)} onDragStart={(e) => onDragStart(e, task.id)} onEdit={setEditTask} />
                        ))}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Unscheduled-time tasks (no scheduledTime) pinned under each day */}
          <div className="border-t border-magy-border p-2 grid gap-1" style={{ gridTemplateColumns: `4rem repeat(${days.length}, 1fr)` }}>
            <div className="text-[10px] text-magy-muted pr-2 pt-1 text-right">{t('calendar.noTime')}</div>
            {days.map((date) => {
              const key = toDateString(date);
              const dayTasks = tasksForDate(date).filter((task) => !task.scheduledTime);
              return (
                <div key={key} className="flex flex-col gap-0.5 border-l border-magy-border/60 pl-1">
                  {dayTasks.map((task) => (
                    <TaskChip key={task.id} task={task} colorHex={taskColorHex(task, projectsById)} onDragStart={(e) => onDragStart(e, task.id)} onEdit={setEditTask} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/** Controlled create modal — preset with the clicked calendar day. */}
      <CreateTaskModal open={createOpen} onOpenChange={setCreateOpen} initialDueDate={createDate} />
      {/** Per-date edit modal — each habit occurrence keeps its own subtasks. */}
      {editTask && (
        <EditTaskModal task={editTask} open onOpenChange={(open) => !open && setEditTask(null)} />
      )}
    </div>
  );
};
