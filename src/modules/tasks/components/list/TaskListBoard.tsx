import { cn } from '@/lib/utils';
import { taskGroupsOf } from '../../taskGroups';
import { MAIN_TASK_GROUPS, SIDE_TASK_GROUPS, TaskFilter, TaskGroupKey } from '../../types';
import type { Task, TaskGroup, TaskSort } from '../../types';
import { TaskListSection } from './TaskListSection';

interface TaskListBoardProps {
  tasks: Task[];
  filter: TaskFilter;
  sort: TaskSort;
  isSearching: boolean;
}

export const TaskListBoard: React.FC<TaskListBoardProps> = ({ tasks, filter, sort, isSearching }) => {
  const groups = taskGroupsOf(tasks, sort).filter((group) => group.tasks.length > 0);
  const main = groups.filter((group) => MAIN_TASK_GROUPS.includes(group.key));
  const side = groups.filter((group) => SIDE_TASK_GROUPS.includes(group.key));
  const isSplit = main.length > 0 && side.length > 0;

  const renderSection = (group: TaskGroup) => (
    <TaskListSection
      key={group.key}
      group={group}
      isForcedOpen={isSearching}
      isInitiallyOpen={group.key !== TaskGroupKey.Done || filter === TaskFilter.Completed}
    />
  );

  return (
    <div className={cn('grid gap-6 items-start', isSplit && 'xl:grid-cols-3')}>
      {main.length > 0 && (
        <div className={cn('flex flex-col gap-4 min-w-0', isSplit && 'xl:col-span-2')}>{main.map(renderSection)}</div>
      )}
      {side.length > 0 && <div className="flex flex-col gap-4 min-w-0">{side.map(renderSection)}</div>}
    </div>
  );
};
