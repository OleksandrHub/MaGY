import React, { useMemo, useState } from 'react';
import type { Task } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf, isString } from '@/utils/uiState';
import { toDateString, addDays, parseDateString } from '../tasks/dateUtils';
import { CreateTaskModal } from '../tasks/components/CreateTaskModal';
import { EditTaskModal } from '../tasks/components/EditTaskModal';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react';
import { weekDays, addMonths, formatMonthLabel } from './calendarUtils';
import { SegmentedControl } from './components/SegmentedControl';
import { MonthView } from './components/MonthView';
import { TimeGridView } from './components/TimeGridView';
import { TaskTimelineView } from './components/TaskTimelineView';

type CalendarView = 'month' | 'week' | 'day' | 'task';
type RetroFilter = 'all' | 'completed' | 'habits';

const VIEW_OPTIONS = [
  { value: 'month' as const, labelKey: 'calendar.view.month' },
  { value: 'week' as const, labelKey: 'calendar.view.week' },
  { value: 'day' as const, labelKey: 'calendar.view.day' },
  { value: 'task' as const, labelKey: 'calendar.view.task' },
];

const FILTER_OPTIONS = [
  { value: 'all' as const, labelKey: 'calendar.filter.all' },
  { value: 'completed' as const, labelKey: 'calendar.filter.archive' },
  { value: 'habits' as const, labelKey: 'calendar.filter.habits' },
];

// A day browsed earlier today is restored; the next day opens on today again.
interface StoredAnchor {
  date: string;
  savedOn: string;
}

const isStoredAnchor = (value: unknown): boolean => {
  const anchor = value as Partial<StoredAnchor> | null;
  return typeof anchor?.date === 'string' && typeof anchor.savedOn === 'string';
};

export const CalendarModule: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const moveTaskDate = useTaskStore((state) => state.moveTaskDate);
  const toggleSubtask = useTaskStore((state) => state.toggleSubtask);
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const projects = useProjectStore((state) => state.projects);
  const [view, setView] = usePersistedState<CalendarView>('calendar.view', 'month', isOneOf(VIEW_OPTIONS.map((o) => o.value)));
  const [filter, setFilter] = usePersistedState<RetroFilter>('calendar.filter', 'all', isOneOf(FILTER_OPTIONS.map((o) => o.value)));
  const today = toDateString(new Date());
  const [storedAnchor, setStoredAnchor] = usePersistedState<StoredAnchor>('calendar.anchor', { date: today, savedOn: today }, isStoredAnchor);
  const anchorDate = storedAnchor.savedOn === today ? storedAnchor.date : today;
  const anchor = useMemo(() => parseDateString(anchorDate), [anchorDate]);
  const setAnchor = (date: Date) => setStoredAnchor({ date: toDateString(date), savedOn: toDateString(new Date()) });
  // Task picked in the «By task» view (series base occurrence or a standalone task).
  const [taskViewId, setTaskViewId] = usePersistedState('calendar.task', '', isString);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState<string | undefined>(undefined);
  // Task whose edit modal is open (from a chip click — per-date editing).
  const [editTask, setEditTask] = useState<Task | null>(null);
  // Task being dragged across the calendar, with the grabbed block's start so
  // the whole plan shifts around the block the user holds.
  const draggedTask = React.useRef<{ id: string; anchorStart?: string } | null>(null);

  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  // #region Derived data

  // Tasks grouped by day, then filtered by the retrospective filter.
  // Completed tasks stay on their due date (history visible where the user
  // scheduled them); tasks without a due date fall back to the completion
  // date. Habit series stay visible on every future occurrence.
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

  // #region Drag and drop

  // Day-cell drop: whole-day task, or :00 when the month view passes an hour.
  const handleDrop = (e: React.DragEvent, targetDate: Date, hour?: number) => {
    e.preventDefault();
    const dragged = draggedTask.current;
    draggedTask.current = null;
    if (!dragged) return;
    const time = hour !== undefined ? `${String(hour).padStart(2, '0')}:00` : undefined;
    moveTaskDate(dragged.id, toDateString(targetDate), time, dragged.anchorStart);
  };

  // Grid drop snaps to the 30-minute lattice (:00 / :30), never to 14:16.
  // A snap past the last cell clamps to 23:30 instead of rolling into 24:00.
  const handleMinuteDrop = (e: React.DragEvent, targetDate: Date, hour: number) => {
    e.preventDefault();
    const dragged = draggedTask.current;
    draggedTask.current = null;
    if (!dragged) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const raw = Math.min(59, Math.max(0, ((e.clientY - rect.top) / rect.height) * 60));
    const snapped = Math.round(raw / 30) * 30;
    let dropHour = hour + Math.floor(snapped / 60);
    let dropMinute = snapped % 60;
    if (dropHour > 23) {
      dropHour = 23;
      dropMinute = 30;
    }
    const time = `${String(dropHour).padStart(2, '0')}:${String(dropMinute).padStart(2, '0')}`;
    moveTaskDate(dragged.id, toDateString(targetDate), time, dragged.anchorStart);
  };

  const onDragStart = (e: React.DragEvent, taskId: string, blockStart?: string) => {
    draggedTask.current = { id: taskId, anchorStart: blockStart };
    e.dataTransfer.effectAllowed = 'move';
  };

  // #endregion

  const openCreateOn = (date?: Date) => {
    setCreateDate(date ? toDateString(date) : undefined);
    setCreateOpen(true);
  };

  // Week / day views share the hour grid; day = single column.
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

  // #endregion

  // #region Render

  return (
    <div className="font-body">
      {/* Header: title, view switcher, filter, navigation */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('calendar.title')}</h2>

        <SegmentedControl
          options={VIEW_OPTIONS}
          value={view}
          onChange={setView}
        />

        {/* Period navigation is only meaningful for the grid views. */}
        {view !== 'task' && (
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
        )}

        <div className="flex items-center gap-2 ml-auto">
          {view !== 'task' && (
            <SegmentedControl
              size="xs"
              options={FILTER_OPTIONS}
              value={filter}
              onChange={setFilter}
              activeClassName="bg-magy-violet-primary! text-magy-dark-bg!"
            />
          )}
          <Button
            onClick={() => openCreateOn(undefined)}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <PlusIcon /> {t('calendar.addTask')}
          </Button>
        </div>
      </div>

      {view === 'task' ? (
        <TaskTimelineView
          tasks={tasks}
          projectsById={projectsById}
          selectedTaskId={taskViewId}
          onSelectTask={setTaskViewId}
          onEdit={setEditTask}
          onToggleSubtask={toggleSubtask}
          onToggleTask={toggleTask}
        />
      ) : view === 'month' ? (
        <MonthView
          anchor={anchor}
          tasksByDate={tasksByDate}
          projectsById={projectsById}
          onDrop={handleDrop}
          onCreate={openCreateOn}
          onDragStart={onDragStart}
          onEdit={setEditTask}
        />
      ) : (
        <TimeGridView
          days={days}
          tasksByDate={tasksByDate}
          projectsById={projectsById}
          onMinuteDrop={handleMinuteDrop}
          onCreate={openCreateOn}
          onDragStart={onDragStart}
          onEdit={setEditTask}
        />
      )}

      {/* Controlled create modal — preset with the clicked calendar day. */}
      <CreateTaskModal open={createOpen} onOpenChange={setCreateOpen} initialDueDate={createDate} />
      {/* Per-date edit modal — each habit occurrence keeps its own subtasks. */}
      {editTask && (
        <EditTaskModal task={editTask} open onOpenChange={(open) => !open && setEditTask(null)} />
      )}
    </div>
  );
};

// #endregion
