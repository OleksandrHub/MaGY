import { useEffect, useMemo, useState } from 'react';
import { CalendarCheckIcon, ChevronLeftIcon, ChevronRightIcon, EraserIcon, PlusIcon, WandSparklesIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { TimeGridView } from '@/modules/calendar/components/TimeGridView';
import { taskColorHex } from '@/modules/calendar/components/TaskChip';
import { weekDays } from '@/modules/calendar/calendarUtils';
import { addDays, formatShortDateString, toDateString, todayDateString } from '@/modules/tasks/dateUtils';
import type { Task } from '@/modules/tasks/types';
import { useScheduleStore } from './store/useScheduleStore';
import { plannedDaysByKey, plannedMinutesByKey, slotsByDate, slotsOnDates, staleTargetKeys } from './utils';
import { WeekTargetsPanel } from './components/WeekTargetsPanel';
import { useSlotDrag } from './hooks';
import { SlotDialog } from './components/SlotDialog';
import { ClearWeekDialog } from './components/ClearWeekDialog';
import type { AutoPlanResult, Slot, SlotDialogState, SlotLayer } from './types';
import { PREVIEW_SLOT_PREFIX } from './types';
import { autoPlan } from './autoPlan';
import { fixedSlotsOf, planCandidates } from './candidates';
import { AutoPlanBar } from './components/AutoPlanBar';
import { TransferWeekDialog } from './components/TransferWeekDialog';
import { planTransfer } from './transfer';
import type { TransferPlan } from './transfer';
import { SCHEDULE_CUSTOMIZATION } from './customization';
import { useCustomization } from '@/hooks/useCustomization';
import { useSleepStore } from '@/modules/sleep/store/useSleepStore';
import { ModuleSettingsButton } from '@/components/customization/ModuleSettingsButton';

const NO_TASKS = new Map<string, Task[]>();
const MISSING_COLOR = '#888888';
const DAYS_PER_WEEK = 7;
const MINUTES_PER_HOUR = 60;

interface ScheduleModuleProps {
  onOpenSettings?: () => void;
}

export const ScheduleModule: React.FC<ScheduleModuleProps> = ({ onOpenSettings }) => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const slots = useScheduleStore((state) => state.slots);
  const addSlot = useScheduleStore((state) => state.addSlot);
  const updateSlot = useScheduleStore((state) => state.updateSlot);
  const removeSlot = useScheduleStore((state) => state.removeSlot);
  const removeSlotsOn = useScheduleStore((state) => state.removeSlotsOn);
  const targets = useScheduleStore((state) => state.targets);
  const setTarget = useScheduleStore((state) => state.setTarget);
  const updateTarget = useScheduleStore((state) => state.updateTarget);
  const removeTarget = useScheduleStore((state) => state.removeTarget);
  const remapTargetKeys = useScheduleStore((state) => state.remapTargetKeys);
  const [anchor, setAnchor] = useState(() => new Date());
  const [dialog, setDialog] = useState<SlotDialogState | null>(null);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const { onDragStart, onDrop } = useSlotDrag();
  const [plan, setPlan] = useState<AutoPlanResult | null>(null);
  const [transfer, setTransfer] = useState<TransferPlan | null>(null);
  const saveScheduledTasks = useTaskStore((state) => state.saveScheduledTasks);
  const sleepNorm = useSleepStore((state) => state.norm);
  const { values } = useCustomization(SCHEDULE_CUSTOMIZATION);

  useEffect(() => {
    const keyMap = staleTargetKeys(targets.map((target) => target.taskKey), tasks);
    if (keyMap.size > 0) remapTargetKeys(keyMap);
  }, [targets, tasks, remapTargetKeys]);

  const days = useMemo(() => weekDays(anchor), [anchor]);
  const weekDates = days.map(toDateString);
  const weekSlots = slotsOnDates(slots, weekDates);
  const breaksCountedKeys = new Set(targets.filter((target) => target.breaks?.length).map((target) => target.taskKey));
  const plannedByKey = plannedMinutesByKey(weekSlots, tasks, breaksCountedKeys);
  const tasksById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks]);
  const projectsById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);

  const previewSlots: Slot[] = (plan?.proposals ?? []).map((proposal, index) => ({ ...proposal, id: `${PREVIEW_SLOT_PREFIX}${index}` }));
  const isPreviewSlot = (slot: Slot) => slot.id.startsWith(PREVIEW_SLOT_PREFIX);

  const proposeWeek = () =>
    setPlan(
      autoPlan({
        weekStart: weekDates[0],
        candidates: planCandidates(targets, tasks, projects, plannedByKey, plannedDaysByKey(weekSlots, tasks), slots.filter((slot) => slot.date < weekDates[0])),
        fixedSlots: fixedSlotsOf(weekSlots, tasks, targets),
        sleep: sleepNorm,
        limits: {
          dayCapacityMinutes: values.dayCapacityHours * MINUTES_PER_HOUR,
          maxStretchMinutes: values.maxStretchHours * MINUTES_PER_HOUR,
          weeklyBufferMinutes: values.weeklyBufferHours * MINUTES_PER_HOUR,
        },
      })
    );

  const dropProposal = (slot: Slot) => {
    if (!plan) return;
    const index = Number(slot.id.slice(PREVIEW_SLOT_PREFIX.length));
    setPlan({ ...plan, proposals: plan.proposals.filter((_, i) => i !== index) });
  };

  const acceptPlan = () => {
    plan?.proposals.forEach(addSlot);
    setPlan(null);
  };

  const slotLayer: SlotLayer = {
    byDate: slotsByDate([...slots, ...previewSlots]),
    titleOf: (slot) => tasksById.get(slot.taskId)?.title ?? t('slot.missingTask'),
    colorOf: (slot) => {
      const task = tasksById.get(slot.taskId);
      return task ? taskColorHex(task, projectsById) : MISSING_COLOR;
    },
    onDragStart,
    onEdit: (slot) => (isPreviewSlot(slot) ? dropProposal(slot) : setDialog({ mode: 'edit', slot })),
    isPreview: isPreviewSlot,
  };

  const weekLabel = `${formatShortDateString(weekDates[0])} – ${formatShortDateString(weekDates[DAYS_PER_WEEK - 1])}`;
  const defaultDate = weekDates.includes(todayDateString()) ? todayDateString() : weekDates[0];

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[34rem] flex-col font-body">
      <div className="mb-4 flex shrink-0 flex-wrap items-center gap-3">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('schedule.title')}</h2>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setAnchor(addDays(anchor, -DAYS_PER_WEEK))} aria-label={t('calendar.prev')} className="text-magy-muted hover:text-magy-lime-text">
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-40 text-center text-sm font-bold text-magy-text">{weekLabel}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => setAnchor(addDays(anchor, DAYS_PER_WEEK))} aria-label={t('calendar.next')} className="text-magy-muted hover:text-magy-lime-text">
            <ChevronRightIcon />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())} className="ml-1 text-magy-teal-text! hover:bg-magy-surface-hover">
            {t('calendar.today')}
          </Button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {weekSlots.length > 0 && (
            <Button variant="outline" onClick={() => setTransfer(planTransfer(weekSlots, tasks))} className="border-magy-border text-magy-text">
              <CalendarCheckIcon /> {t('schedule.transfer.button')}
            </Button>
          )}
          {weekSlots.length > 0 && (
            <Button variant="ghost" onClick={() => setIsClearOpen(true)} className="text-magy-muted hover:text-magy-error-text">
              <EraserIcon /> {t('slot.clearWeek')}
            </Button>
          )}
          <Button onClick={proposeWeek} disabled={targets.length === 0} className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">
            <WandSparklesIcon /> {t('schedule.autoPlan.button')}
          </Button>
          <Button variant="outline" onClick={() => setDialog({ mode: 'create', date: defaultDate })} className="border-magy-border text-magy-text">
            <PlusIcon /> {t('slot.add')}
          </Button>
          <ModuleSettingsButton onClick={onOpenSettings} />
        </div>
      </div>

      {plan && (
        <AutoPlanBar
          result={plan}
          titleOf={(taskId) => tasksById.get(taskId)?.title ?? t('slot.missingTask')}
          onAccept={acceptPlan}
          onCancel={() => setPlan(null)}
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <TimeGridView
            days={days}
            tasksByDate={NO_TASKS}
            projectsById={projectsById}
            onMinuteDrop={onDrop}
            onCreate={(date) => setDialog({ mode: 'create', date: toDateString(date) })}
            onDragStart={() => undefined}
            onEdit={() => undefined}
            slotLayer={slotLayer}
          />
        </div>
        <div className="flex min-h-0 lg:w-72 lg:shrink-0">
          <WeekTargetsPanel
            targets={targets}
            plannedByKey={plannedByKey}
            tasks={tasks}
            projects={projects}
            onSetTarget={setTarget}
            onUpdateTarget={updateTarget}
            onRemoveTarget={removeTarget}
          />
        </div>
      </div>

      {dialog && (
        <SlotDialog
          key={dialog.mode === 'edit' ? dialog.slot.id : 'create'}
          state={dialog}
          tasks={tasks}
          slots={slots}
          projects={projects}
          onSave={(draft) => (dialog.mode === 'edit' ? updateSlot(dialog.slot.id, draft) : addSlot(draft))}
          onDelete={dialog.mode === 'edit' ? () => removeSlot(dialog.slot.id) : undefined}
          onClose={() => setDialog(null)}
        />
      )}

      {transfer && (
        <TransferWeekDialog
          plan={transfer}
          titleOf={(taskId) => tasksById.get(taskId)?.title ?? t('slot.missingTask')}
          onConfirm={() => {
            const fresh = planTransfer(weekSlots, useTaskStore.getState().tasks);
            saveScheduledTasks(fresh.tasks, fresh.changed);
            setTransfer(null);
            toast.success(t('schedule.transfer.done', { n: fresh.changed.length }));
          }}
          onClose={() => setTransfer(null)}
        />
      )}

      {isClearOpen && (
        <ClearWeekDialog
          count={weekSlots.length}
          onConfirm={() => {
            removeSlotsOn(weekDates);
            setIsClearOpen(false);
          }}
          onClose={() => setIsClearOpen(false)}
        />
      )}
    </div>
  );
};
