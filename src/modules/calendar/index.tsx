import React, { useMemo, useState } from 'react';
import type { Task } from '@/modules/tasks/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { toDateString, addDays, parseDateString } from '../tasks/dateUtils';
import { CreateTaskModal } from '../tasks/components/CreateTaskModal';
import { EditTaskModal } from '../tasks/components/EditTaskModal';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react';
import { weekDays, addMonths, formatMonthLabel } from './calendarUtils';
import { SegmentedControl } from './components/SegmentedControl';
import { MonthView } from './components/MonthView';
import { TimeGridView } from './components/TimeGridView';
import { taskColorHex } from './components/TaskChip';
import { useSlotStore } from '@/modules/planner/store/useSlotStore';
import { slotsByDate } from '@/modules/planner/utils';
import { scheduledKeysOn, taskKeyOf } from '@/modules/planner/slotQueries';
import { SlotDialog } from '@/modules/planner/components/SlotDialog';
import type { AutoPlanResult, Slot, SlotDialogState, SlotLayer } from '@/modules/planner/types';
import { PREVIEW_SLOT_PREFIX } from '@/modules/planner/types';
import { AutoPlanBar } from '@/modules/planner/components/AutoPlanBar';
import { ClearWeekDialog } from '@/modules/planner/components/ClearWeekDialog';
import { autoPlan } from '@/modules/planner/autoPlan';
import { fixedSlotsOf, planCandidates, slotsInWeek } from '@/modules/planner/candidates';
import { usePlanningContext } from '@/modules/planner/hooks/usePlanningContext';
import { ConflictDialog } from '@/modules/planner/components/ConflictDialog';
import { useSlotMover } from '@/modules/planner/hooks/useSlotMover';
import { EraserIcon, WandSparklesIcon } from 'lucide-react';

type CalendarView = 'month' | 'week' | 'day';
type RetroFilter = 'all' | 'completed';

const VIEW_OPTIONS = [
  { value: 'month' as const, labelKey: 'calendar.view.month' },
  { value: 'week' as const, labelKey: 'calendar.view.week' },
  { value: 'day' as const, labelKey: 'calendar.view.day' },
];

const FILTER_OPTIONS = [
  { value: 'all' as const, labelKey: 'calendar.filter.all' },
  { value: 'completed' as const, labelKey: 'calendar.filter.archive' },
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
  const projects = useProjectStore((state) => state.projects);
  const [view, setView] = usePersistedState<CalendarView>('calendar.view', 'month', isOneOf(VIEW_OPTIONS.map((o) => o.value)));
  const [filter, setFilter] = usePersistedState<RetroFilter>('calendar.filter', 'all', isOneOf(FILTER_OPTIONS.map((o) => o.value)));
  const today = toDateString(new Date());
  const [storedAnchor, setStoredAnchor] = usePersistedState<StoredAnchor>('calendar.anchor', { date: today, savedOn: today }, isStoredAnchor);
  const anchorDate = storedAnchor.savedOn === today ? storedAnchor.date : today;
  const anchor = useMemo(() => parseDateString(anchorDate), [anchorDate]);
  const setAnchor = (date: Date) => setStoredAnchor({ date: toDateString(date), savedOn: toDateString(new Date()) });
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState<string | undefined>(undefined);
  // Task whose edit modal is open (from a chip click — per-date editing).
  const [editTask, setEditTask] = useState<Task | null>(null);
  // Task being dragged across the calendar, with the grabbed block's start so
  // the whole plan shifts around the block the user holds.
  const draggedTask = React.useRef<{ id: string; anchorStart?: string } | null>(null);
  const draggedSlot = React.useRef<Slot | null>(null);
  const slots = useSlotStore((state) => state.slots);
  const addSlot = useSlotStore((state) => state.addSlot);
  const removeSlot = useSlotStore((state) => state.removeSlot);
  const removeSlotsOn = useSlotStore((state) => state.removeSlotsOn);
  const [isClearWeekOpen, setIsClearWeekOpen] = useState(false);
  const [slotDialog, setSlotDialog] = useState<SlotDialogState | null>(null);
  const [autoPlanResult, setAutoPlanResult] = useState<AutoPlanResult | null>(null);
  const planningContext = usePlanningContext();
  const { moveSlot, conflict, applyMoves, keepOverlap, undoMove } = useSlotMover();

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
    const slot = draggedSlot.current;
    draggedTask.current = null;
    draggedSlot.current = null;
    if (!dragged && !slot) return;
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
    if (slot) {
      moveSlot(slot, { date: toDateString(targetDate), start: time });
      return;
    }
    if (dragged) moveTaskDate(dragged.id, toDateString(targetDate), time, dragged.anchorStart);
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

  const tasksById = new Map(tasks.map((task) => [task.id, task]));

  const proposeWeek = () => {
    const weekDates = weekDays(anchor).map(toDateString);
    const weekSlots = slotsInWeek(slots, weekDates);
    setAutoPlanResult(
      autoPlan({
        weekStart: weekDates[0],
        candidates: planCandidates(tasks, weekSlots, slots.filter((slot) => slot.date < weekDates[0])),
        fixedSlots: fixedSlotsOf(weekSlots, tasks),
        ...planningContext,
      })
    );
  };

  const visibleWeekDates = weekDays(anchor).map(toDateString);
  const visibleWeekSlotCount = slotsInWeek(slots, visibleWeekDates).length;

  const clearWeek = () => {
    removeSlotsOn(visibleWeekDates);
    setIsClearWeekOpen(false);
  };

  const previewSlots: Slot[] = (autoPlanResult?.proposals ?? []).map((proposal, index) => ({
    ...proposal,
    id: `${PREVIEW_SLOT_PREFIX}${index}`,
  }));
  const isPreviewSlot = (slot: Slot) => slot.id.startsWith(PREVIEW_SLOT_PREFIX);

  const dropProposal = (slot: Slot) => {
    if (!autoPlanResult) return;
    const index = Number(slot.id.slice(PREVIEW_SLOT_PREFIX.length));
    setAutoPlanResult({ ...autoPlanResult, proposals: autoPlanResult.proposals.filter((_, i) => i !== index) });
  };

  const acceptAutoPlan = () => {
    autoPlanResult?.proposals.forEach(addSlot);
    setAutoPlanResult(null);
  };
  const slotLayer: SlotLayer = {
    byDate: slotsByDate([...slots, ...previewSlots]),
    titleOf: (slot) => tasksById.get(slot.taskId)?.title ?? t('slot.missingTask'),
    colorOf: (slot) => {
      const task = tasksById.get(slot.taskId);
      return task ? taskColorHex(task, projectsById) : '#888888';
    },
    onDragStart: (event, slot) => {
      draggedSlot.current = slot;
      event.dataTransfer.effectAllowed = 'move';
    },
    onEdit: (slot) => (isPreviewSlot(slot) ? dropProposal(slot) : setSlotDialog({ mode: 'edit', slot })),
    isPreview: isPreviewSlot,
    hidesTask: (task, date) => scheduledKeysOn(slots, tasks, date).has(taskKeyOf(task)),
  };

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
    <div className="flex h-[calc(100dvh-7rem)] min-h-[34rem] flex-col font-body">
      {/* Header: title, view switcher, filter, navigation */}
      <div className="mb-4 flex shrink-0 flex-wrap items-center gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('calendar.title')}</h2>

        <SegmentedControl
          options={VIEW_OPTIONS}
          value={view}
          onChange={setView}
        />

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
          <SegmentedControl
            size="xs"
            options={FILTER_OPTIONS}
            value={filter}
            onChange={setFilter}
            activeClassName="bg-magy-violet-primary! text-magy-dark-bg!"
          />
          {view === 'week' && (
            <Button onClick={proposeWeek} className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">
              <WandSparklesIcon /> {t('autoPlan.button')}
            </Button>
          )}
          {view === 'week' && visibleWeekSlotCount > 0 && (
            <Button
              variant="ghost"
              onClick={() => setIsClearWeekOpen(true)}
              className="text-magy-muted hover:text-magy-error-text"
            >
              <EraserIcon /> {t('slot.clearWeek')}
            </Button>
          )}
          {view !== 'month' && (
            <Button
              variant="outline"
              onClick={() => setSlotDialog({ mode: 'create', date: toDateString(view === 'day' ? anchor : new Date()) })}
              className="border-dashed border-magy-border text-magy-text"
            >
              <PlusIcon /> {t('slot.add')}
            </Button>
          )}
          <Button
            onClick={() => openCreateOn(undefined)}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <PlusIcon /> {t('calendar.addTask')}
          </Button>
        </div>
      </div>

      {autoPlanResult && (
        <AutoPlanBar
          result={autoPlanResult}
          titleOf={(taskId) => tasksById.get(taskId)?.title ?? t('slot.missingTask')}
          onAccept={acceptAutoPlan}
          onCancel={() => setAutoPlanResult(null)}
        />
      )}

      {view === 'month' ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <MonthView
            anchor={anchor}
            tasksByDate={tasksByDate}
            projectsById={projectsById}
            onDrop={handleDrop}
            onCreate={openCreateOn}
            onDragStart={onDragStart}
            onEdit={setEditTask}
          />
        </div>
      ) : (
        <TimeGridView
          days={days}
          tasksByDate={tasksByDate}
          projectsById={projectsById}
          onMinuteDrop={handleMinuteDrop}
          onCreate={openCreateOn}
          onDragStart={onDragStart}
          onEdit={setEditTask}
          slotLayer={slotLayer}
        />
      )}

      {conflict && (
        <ConflictDialog
          conflict={conflict}
          titleOf={(taskId) => tasksById.get(taskId)?.title ?? t('slot.missingTask')}
          onApply={applyMoves}
          onKeep={keepOverlap}
          onUndo={undoMove}
        />
      )}

      {isClearWeekOpen && (
        <ClearWeekDialog count={visibleWeekSlotCount} onConfirm={clearWeek} onClose={() => setIsClearWeekOpen(false)} />
      )}


      {slotDialog && (
        <SlotDialog
          key={slotDialog.mode === 'edit' ? slotDialog.slot.id : 'create'}
          state={slotDialog}
          tasks={tasks}
          slots={slots}
          projects={projects}
          onSave={(draft) => (slotDialog.mode === 'edit' ? moveSlot(slotDialog.slot, draft) : addSlot(draft))}
          onDelete={slotDialog.mode === 'edit' ? () => removeSlot(slotDialog.slot.id) : undefined}
          onClose={() => setSlotDialog(null)}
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
