import { useMemo, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import type { Task } from '../types';

export const useHabitSeries = (task: Task) => {
  const allTasks = useTaskStore((state) => state.tasks);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      allTasks
        .filter((row) => row.seriesId === task.seriesId)
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [allTasks, task.seriesId]
  );

  const viewed = rows.find((row) => row.id === pickedId) ?? rows.find((row) => row.id === task.id) ?? task;

  return { rows, viewed, setPickedId };
};
