import React from 'react';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { truncateText } from '@/utils/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Task } from '../types';
import { DecomposeHint } from './task-card/DecomposeHint';
import { SubtaskList } from './task-card/SubtaskList';
import { TaskActions } from './task-card/TaskActions';
import { TaskBadges } from './task-card/TaskBadges';
import { TaskCompletionControl } from './task-card/TaskCompletionControl';
import { WeeklyProgressBadge } from './task-card/WeeklyProgressBadge';
import { isRecurringTask } from '../recurring';
import { TaskFooterActions } from './task-card/TaskFooterActions';
import { useTaskProjects } from './task-card/useTaskProjects';
import { useCustomization } from '@/hooks/useCustomization';
import { TASKS_CUSTOMIZATION } from '../customization';

// #region Component

interface TaskCardProps {
  task: Task;
  // Extra row pinned to the bottom of the card (the habit date switcher).
  footer?: React.ReactNode;
}

// A task card: completion control, title, actions, badges, subtasks and the
// bottom action row. Each part lives in ./task-card.
export const TaskCard: React.FC<TaskCardProps> = ({ task, footer }) => {
  const project = useTaskProjects(task)[0];
  const { values } = useCustomization(TASKS_CUSTOMIZATION);

  return (
    <Card
      className={`group bg-magy-surface border border-magy-border text-magy-text shadow-sm gap-0 py-0 ${
        task.isCompleted ? 'opacity-70' : ''
      }`}
    >
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start gap-3 min-w-0">
          {isRecurringTask(task) ? <WeeklyProgressBadge task={task} /> : <TaskCompletionControl task={task} />}
          {project && values.showProjects && (
            <span
              className="mt-2 size-2 shrink-0 rounded-full"
              style={{ backgroundColor: PROJECT_COLOR_HEX[project.color] }}
              title={project.name}
            />
          )}
          <CardTitle
            className={`text-base font-body font-semibold leading-snug break-words flex-1 min-w-0 ${
              task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'
            }`}
            title={task.title}
          >
            {truncateText(task.title)}
          </CardTitle>
          <TaskActions task={task} />
        </div>
        <TaskBadges task={task} />
      </CardHeader>

      <CardContent className="px-4 pb-3">
        {values.showSubtasks && <SubtaskList task={task} />}
        {values.showDecomposeHint && <DecomposeHint task={task} />}
        <TaskFooterActions task={task} />
      </CardContent>

      {footer && (
        <div className="mx-4 sm:mx-6 mb-3 flex items-center justify-between gap-1 min-w-0 border-t border-magy-border py-2">
          {footer}
        </div>
      )}
    </Card>
  );
};

// #endregion
