import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { TaskPicker } from '@/components/TaskPicker';
import { DateField } from '@/components/DateField';
import { bindableTasks } from '@/utils/taskPicker';
import { importanceOf } from '@/modules/tasks/importance';
import type { Project } from '@/modules/projects/types';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TimeInput } from '@/components/TimeInput';
import type { Task } from '@/modules/tasks/types';
import { DEFAULT_SLOT_MINUTES } from '../types';
import type { Slot, SlotDialogState, SlotDraft } from '../types';
import { dayPatternOf } from '../candidates';
import { lastSlotOf, patternOfSlot, shapeOfPattern, shiftShape, validBreaks } from '../slotShape';
import { SlotBreaksField } from './SlotBreaksField';

interface SlotDialogProps {
  state: SlotDialogState;
  tasks: Task[];
  slots: Slot[];
  projects: Project[];
  onSave: (draft: SlotDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const FIELD_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text text-sm';

const initialDraft = (state: SlotDialogState): Partial<SlotDraft> =>
  state.mode === 'edit' ? state.slot : { date: state.date, start: state.start, minutes: DEFAULT_SLOT_MINUTES };

export const SlotDialog: React.FC<SlotDialogProps> = ({ state, tasks, slots, projects, onSave, onDelete, onClose }) => {
  const t = useT();
  const [draft, setDraft] = useState<Partial<SlotDraft>>(initialDraft(state));

  const pickable = bindableTasks(tasks.filter((task) => !task.isArchived), projects).sort(
    (a, b) => importanceOf(b.task) - importanceOf(a.task) || a.task.title.localeCompare(b.task.title)
  );
  const isComplete = !!draft.taskId && !!draft.date && !!draft.start && (draft.minutes ?? 0) > 0;

  const pickTask = (taskId: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || state.mode === 'edit') {
      setDraft({ ...draft, taskId: taskId || undefined });
      return;
    }
    const last = lastSlotOf(task, tasks, slots);
    const pattern = (last && patternOfSlot(last)) ?? dayPatternOf(task);
    if (!pattern) {
      setDraft({ ...draft, taskId });
      return;
    }
    const shape = shapeOfPattern(pattern);
    setDraft({ ...draft, taskId, ...(draft.start ? shiftShape(shape, draft.start) : shape) });
  };

  const save = () => {
    if (!isComplete) return;
    const complete = draft as SlotDraft;
    onSave({ ...complete, breaks: validBreaks(complete.start, complete.minutes, complete.breaks) });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">
            {t(state.mode === 'edit' ? 'slot.editTitle' : 'slot.createTitle')}
          </DialogTitle>
        </DialogHeader>
        <TaskPicker
          tasks={pickable}
          selectedId={draft.taskId ?? ''}
          onSelect={pickTask}
          hint={t('slot.pickHint')}
          emptyText={t('slot.noTasks')}
          clearLabel={t('slot.clearTask')}
        />
        <div className="flex flex-wrap items-end gap-3">
          <DateField
            label={t('slot.date')}
            value={draft.date ?? ''}
            placeholder={t('slot.date')}
            onChange={(date) => setDraft({ ...draft, date })}
          />
          <label className="flex flex-col gap-1 text-xs text-magy-muted">
            {t('slot.start')}
            <TimeInput value={draft.start} onChange={(start) => setDraft({ ...draft, start })} aria-label={t('slot.start')} className={`w-20 text-center ${FIELD_CLASS}`} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-magy-muted">
            {t('slot.minutes')}
            <DraftNumberInput value={draft.minutes ?? 0} onChange={(minutes) => setDraft({ ...draft, minutes })} min={5} step={15} className={`w-20 ${FIELD_CLASS}`} />
          </label>
        </div>
        <SlotBreaksField
          start={draft.start}
          minutes={draft.minutes ?? 0}
          breaks={draft.breaks ?? []}
          onChange={(breaks) => setDraft({ ...draft, breaks })}
        />
        <DialogFooter className="mt-2 flex-wrap gap-2">
          {onDelete && (
            <Button variant="ghost" onClick={() => { onDelete(); onClose(); }} className="mr-auto text-magy-error-text">
              {t('slot.delete')}
            </Button>
          )}
          <Button variant="ghost" onClick={onClose} className="text-magy-muted">
            {t('slot.cancel')}
          </Button>
          <Button onClick={save} disabled={!isComplete}>
            {t('slot.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
