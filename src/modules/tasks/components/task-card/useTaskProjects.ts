import { useMemo } from 'react';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { getTaskProjectIds } from '../../types';
import type { Task } from '../../types';

// The task's projects that are still active (archived projects are hidden).
export const useTaskProjects = (task: Task) => {
  const allProjects = useProjectStore((state) => state.projects);
  return useMemo(
    () => allProjects.filter((p) => getTaskProjectIds(task).includes(p.id) && !p.isArchived),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allProjects, task.projectId, task.projectIds]
  );
};
