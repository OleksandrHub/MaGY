import { useState } from 'react';
import { PlusIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/duration';
import { Button } from '@/components/ui/button';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TaskPicker } from '@/components/TaskPicker';
import { bindableTasks } from '@/utils/taskPicker';
import type { Project } from '@/modules/projects/types';
import type { Task } from '@/modules/tasks/types';
import { MAX_WEEKLY_MINUTES } from '../types';
import type { WeekTarget } from '../types';
import { taskKeyOf } from '../utils';

const MINUTES_PER_HOUR = 60;
const DEFAULT_TARGET_MINUTES = 2 * MINUTES_PER_HOUR;

interface WeekTargetsPanelProps {
  targets: WeekTarget[];
  plannedByKey: Map<string, number>;
  tasks: Task[];
  projects: Project[];
  onSetTarget: (taskKey: string, weeklyMinutes: number) => void;
  onRemoveTarget: (taskKey: string) => void;
}

export const WeekTargetsPanel: React.FC<WeekTargetsPanelProps> = ({
  targets,
  plannedByKey,
  tasks,
  projects,
  onSetTarget,
  onRemoveTarget,
}) => {
  const t = useT();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const titleByKey = new Map(tasks.map((task) => [taskKeyOf(task), task.title]));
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

      {targets.map((target) => {
        const planned = plannedByKey.get(target.taskKey) ?? 0;
        const ratio = target.weeklyMinutes > 0 ? Math.min(1, planned / target.weeklyMinutes) : 0;
        return (
          <div key={target.taskKey} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm text-magy-text">
                {titleByKey.get(target.taskKey) ?? t('slot.missingTask')}
              </span>
              <DraftNumberInput
                value={target.weeklyMinutes / MINUTES_PER_HOUR}
                onChange={(hours) => onSetTarget(target.taskKey, Math.round(hours * MINUTES_PER_HOUR))}
                min={0}
                max={MAX_WEEKLY_MINUTES / MINUTES_PER_HOUR}
                step={0.5}
                aria-label={t('schedule.targets.hours')}
                className="h-7 w-16 bg-magy-surface-2 border-magy-border text-magy-text text-xs text-center"
              />
              <span className="text-xs text-magy-muted">{t('schedule.targets.hoursShort')}</span>
              <Button variant="ghost" size="icon-xs" onClick={() => onRemoveTarget(target.taskKey)} aria-label={t('schedule.targets.remove')} className="text-magy-muted hover:text-magy-error-text">
                <XIcon />
              </Button>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-magy-surface-2">
              <div
                className={cn('h-full rounded-full', ratio >= 1 ? 'bg-magy-lime-primary' : 'bg-magy-violet-primary')}
                style={{ width: `${ratio * 100}%` }}
              />
            </div>
            <span className="text-xs tabular-nums text-magy-muted">
              {t('schedule.targets.progress', { planned: formatDuration(planned), target: formatDuration(target.weeklyMinutes) })}
            </span>
          </div>
        );
      })}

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
