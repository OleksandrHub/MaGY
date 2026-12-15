import { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { addDays, todayDateString, toDateString } from '../../dateUtils';
import { DEFAULT_IMPORTANCE, priorityOfImportance } from '../../importance';
import type { CreateTaskDraft, UpdateCreateTaskDraft } from '../../types';
import { timeBlocksOverlap } from '../../utils';

const emptyDraft = (dueDate?: string): CreateTaskDraft => ({
  title: '',
  type: 'ONE_TIME',
  importance: DEFAULT_IMPORTANCE,
  subtasks: [],
  dueDate,
  projectIds: [],
  timeBlocks: [],
  isRest: false,
});

export const useCreateTaskForm = (isOpen: boolean, initialDueDate: string | undefined, onCreated: () => void) => {
  const addTask = useTaskStore((state) => state.addTask);
  const tasks = useTaskStore((state) => state.tasks);
  const [draft, setDraft] = useState(() => emptyDraft(initialDueDate));
  const [wasOpen, setWasOpen] = useState(false);
  const [isTitleMissing, setTitleMissing] = useState(false);
  const [isOverloaded, setOverloaded] = useState(false);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen && initialDueDate) setDraft((current) => ({ ...current, dueDate: initialDueDate }));
  }

  const update: UpdateCreateTaskDraft = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    if (patch.title?.trim()) setTitleMissing(false);
  };

  const todaysBlocks = tasks
    .filter((task) => task.dueDate === todayDateString() && !task.isArchived && !task.skipped)
    .flatMap((task) => (task.timeBlocks ?? []).filter((block) => block.start && block.minutes > 0));
  const conflicts = draft.timeBlocks.filter(
    (block) => block.start && block.minutes > 0 && todaysBlocks.some((existing) => timeBlocksOverlap(block, existing))
  );

  const create = (dueDate = draft.dueDate) => {
    const { title, type, importance, habitRule, projectIds, estimatedMinutes, timeBlocks, isRest } = draft;
    const subtasks = draft.subtasks.map((subtask) => subtask.title).filter((name) => name.trim() !== '');
    const priority = priorityOfImportance(importance);
    addTask(title, type, priority, subtasks, dueDate, habitRule, projectIds, estimatedMinutes, timeBlocks, importance, isRest);
    setDraft(emptyDraft());
    setOverloaded(false);
    onCreated();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const isEmpty = !draft.title.trim();
    setTitleMissing(isEmpty);
    if (isEmpty) return;
    if (draft.dueDate === todayDateString() && conflicts.length > 0) setOverloaded(true);
    else create();
  };

  return {
    draft,
    update,
    submit,
    isTitleMissing,
    overload: {
      isShown: isOverloaded,
      conflicts,
      addAnyway: () => create(),
      moveToTomorrow: () => create(toDateString(addDays(new Date(), 1))),
      dismiss: () => setOverloaded(false),
    },
  };
};
