import { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { importanceOf, priorityOfImportance } from '../../importance';
import { EditScope, getTaskProjectIds } from '../../types';
import type { EditTaskDraft, Task, UpdateEditTaskDraft } from '../../types';

const draftOf = (task: Task): EditTaskDraft => ({
  title: task.title,
  description: task.description ?? '',
  projectIds: getTaskProjectIds(task),
  importance: importanceOf(task),
  dueDate: task.dueDate,
  timeBlocks: task.timeBlocks ?? [],
  estimatedMinutes: task.estimatedMinutes,
  habitRule: task.habitRule,
  subtasks: task.subtasks,
  assigneeUid: task.assigneeUid,
  isRest: !!task.isRest,
  scope: EditScope.One,
});

export const useEditTaskForm = (task: Task, onSaved: () => void) => {
  const updateTask = useTaskStore((state) => state.updateTask);
  const updateTaskSeries = useTaskStore((state) => state.updateTaskSeries);
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const [draft, setDraft] = useState(() => draftOf(task));

  const update: UpdateEditTaskDraft = (patch) => setDraft((current) => ({ ...current, ...patch }));

  const assigneeOf = (uid?: string) => {
    if (!uid) return undefined;
    const friend = friends.find((item) => item.uid === uid);
    if (friend) return { uid, name: friend.displayName || friend.email?.split('@')[0] || 'User' };
    return authUser?.uid === uid ? { uid, name: authUser.email.split('@')[0] } : undefined;
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;

    const subtasks = draft.subtasks
      .filter((subtask) => subtask.title.trim() !== '')
      .map((subtask, index) => ({ ...subtask, title: subtask.title.trim(), order: index + 1 }));
    const assignee = assigneeOf(draft.assigneeUid);
    const updates = {
      title,
      description: draft.description.trim() || undefined,
      priority: priorityOfImportance(draft.importance),
      importance: draft.importance,
      projectIds: draft.projectIds,
      timeBlocks: draft.timeBlocks,
      estimatedMinutes: draft.estimatedMinutes,
      isRest: draft.isRest || undefined,
      habitRule: task.type === 'HABIT' ? draft.habitRule : undefined,
      assigneeUid: assignee?.uid,
      assigneeName: assignee?.name,
      subtasks,
    };

    if (task.seriesId && draft.scope === EditScope.Series) updateTaskSeries(task.seriesId, updates);
    else updateTask(task.id, { ...updates, dueDate: draft.dueDate });
    onSaved();
  };

  return { draft, update, save };
};
