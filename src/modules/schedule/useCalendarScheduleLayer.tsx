import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { taskColorHex } from '@/modules/calendar/components/TaskChip';
import type { Task } from '@/modules/tasks/types';
import { useScheduleStore } from './store/useScheduleStore';
import { useSlotDrag } from './hooks';
import { slotsByDate, taskKeyOf } from './utils';
import { SlotDialog } from './components/SlotDialog';
import type { Slot, SlotLayer } from './types';

const MISSING_COLOR = '#888888';

const transferredKeys = (tasks: Task[]): Set<string> =>
  new Set(tasks.filter((task) => task.dueDate && task.timeBlocks?.length).map((task) => `${taskKeyOf(task)}@${task.dueDate}`));

export const useCalendarScheduleLayer = (tasks: Task[]) => {
  const t = useT();
  const isEnabled = useModuleStore((state) => state.modules.schedule);
  const slots = useScheduleStore((state) => state.slots);
  const updateSlot = useScheduleStore((state) => state.updateSlot);
  const removeSlot = useScheduleStore((state) => state.removeSlot);
  const projects = useProjectStore((state) => state.projects);
  const [editedSlot, setEditedSlot] = useState<Slot | null>(null);
  const { onDragStart, onDrop } = useSlotDrag();

  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const projectsById = new Map(projects.map((project) => [project.id, project]));
  const onCalendar = transferredKeys(tasks);
  const visible = slots.filter((slot) => {
    const task = tasksById.get(slot.taskId);
    return task && !onCalendar.has(`${taskKeyOf(task)}@${slot.date}`);
  });

  const layer: SlotLayer | undefined = isEnabled
    ? {
        byDate: slotsByDate(visible),
        titleOf: (slot) => tasksById.get(slot.taskId)?.title ?? t('slot.missingTask'),
        colorOf: (slot) => {
          const task = tasksById.get(slot.taskId);
          return task ? taskColorHex(task, projectsById) : MISSING_COLOR;
        },
        onDragStart,
        onEdit: setEditedSlot,
      }
    : undefined;

  const dialog = editedSlot && (
    <SlotDialog
      key={editedSlot.id}
      state={{ mode: 'edit', slot: editedSlot }}
      tasks={tasks}
      slots={slots}
      projects={projects}
      onSave={(draft) => updateSlot(editedSlot.id, draft)}
      onDelete={() => removeSlot(editedSlot.id)}
      onClose={() => setEditedSlot(null)}
    />
  );

  return { layer, onSlotDrop: onDrop, dialog };
};
