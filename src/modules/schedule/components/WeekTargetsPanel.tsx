import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { formatDuration } from '@/utils/duration';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TaskPicker } from '@/components/TaskPicker';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { bindableTasks } from '@/utils/taskPicker';
import type { Project } from '@/modules/projects/types';
import type { Task } from '@/modules/tasks/types';
import type { WeekTarget, WeekTargetChanges } from '../types';
import { WeekTargetRow } from './WeekTargetRow';
import { taskKeyOf } from '../utils';

const DEFAULT_TARGET_MINUTES = 120;
const TARGETS_PAGE_SIZE = 5;

interface WeekTargetsPanelProps {
  targets: WeekTarget[];
  plannedByKey: Map<string, number>;
  tasks: Task[];
  projects: Project[];
  onSetTarget: (taskKey: string, weeklyMinutes: number) => void;
  onUpdateTarget: (taskKey: string, changes: WeekTargetChanges) => void;
  onRemoveTarget: (taskKey: string) => void;
}

export const WeekTargetsPanel: React.FC<WeekTargetsPanelProps> = ({
  targets,
  plannedByKey,
  tasks,
  projects,
  onSetTarget,
  onUpdateTarget,
  onRemoveTarget,
}) => {
  const t = useT();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const pages = usePagination(targets, TARGETS_PAGE_SIZE);
  const titleByKey = new Map(tasks.map((task) => [taskKeyOf(task), task.title]));
  const representatives = new Map(
    bindableTasks(tasks.filter((task) => !task.isArchived), projects).map((item) => [taskKeyOf(item.task), item.task])
  );
  const targetKeys = new Set(targets.map((target) => target.taskKey));
  const pickable = bindableTasks(tasks.filter((task) => !task.isArchived), projects).filter(
    (item) => !targetKeys.has(taskKeyOf(item.task))
  );
  const totalTarget = targets.reduce((sum, target) => sum + target.weeklyMinutes, 0);
  const totalPlanned = targets.reduce((sum, target) => sum + (plannedByKey.get(target.taskKey) ?? 0), 0);

  return (
    <aside className="flex min-h-0 w-full flex-col gap-3 overflow-y-auto rounded-xl border border-magy-border bg-magy-surface p-4">
      <div>
        <h3 className="text-sm font-semibold text-magy-text">{t('schedule.targets.title')}</h3>
        <p className="text-xs text-magy-muted">
          {targets.length > 0
            ? t('schedule.targets.total', { planned: formatDuration(totalPlanned), target: formatDuration(totalTarget) })
            : t('schedule.targets.empty')}
        </p>
      </div>

      {pages.items.map((target) => (
        <WeekTargetRow
          key={target.taskKey}
          target={target}
          title={titleByKey.get(target.taskKey) ?? t('slot.missingTask')}
          task={representatives.get(target.taskKey)}
          plannedMinutes={plannedByKey.get(target.taskKey) ?? 0}
          onChange={(changes) => onUpdateTarget(target.taskKey, changes)}
          onRemove={() => onRemoveTarget(target.taskKey)}
        />
      ))}

      {pages.hasPages && <Pagination {...pages.props} pageSizes={[TARGETS_PAGE_SIZE]} />}

      <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="self-start border-dashed border-magy-border text-magy-text">
            <PlusIcon /> {t('schedule.targets.add')}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] bg-magy-surface border border-magy-border text-magy-text p-3">
          <TaskPicker
            tasks={pickable}
            selectedId=""
            onSelect={(taskId) => {
              const task = tasks.find((item) => item.id === taskId);
              if (task) onSetTarget(taskKeyOf(task), DEFAULT_TARGET_MINUTES);
              setIsPickerOpen(false);
            }}
            hint={t('slot.pickHint')}
            emptyText={t('slot.noTasks')}
            clearLabel={t('slot.clearTask')}
          />
        </PopoverContent>
      </Popover>
    </aside>
  );
};
