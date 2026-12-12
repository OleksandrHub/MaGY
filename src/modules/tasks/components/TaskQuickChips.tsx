import { useState } from 'react';
import { CalendarIcon, EllipsisIcon, FolderIcon, RepeatIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SegmentedControl } from '@/components/SegmentedControl';
import { formatDuration } from '@/utils/duration';
import type { Project } from '@/modules/projects/types';
import { formatDateString, toDateString } from '../dateUtils';
import { IMPORTANCE_DOT_CLASS, NO_IMPORTANCE } from '../importance';
import type { Importance } from '../importance';
import { TaskRhythm } from '../types';
import type { TaskPlanning } from '../types';
import { ImportanceField } from './ImportanceField';
import { WeeklyAmountFields } from './PlanningFields';
import { ProjectPicker } from './ProjectPicker';

const CHIP_CLASS =
  'h-8 gap-1.5 rounded-full border-magy-border bg-magy-surface-2 px-3 text-xs font-normal text-magy-muted hover:bg-magy-surface-hover hover:text-magy-text';
const CHIP_ACTIVE_CLASS = 'border-magy-lime-primary/50 text-magy-text';
const POPOVER_CLASS = 'w-auto max-w-[calc(100vw-2rem)] bg-magy-surface border border-magy-border text-magy-text p-3';

interface ChipProps extends React.ComponentProps<typeof Button> {
  isActive?: boolean;
}

const Chip: React.FC<ChipProps> = ({ isActive, className, ...props }) => (
  <Button type="button" variant="outline" size="sm" className={cn(CHIP_CLASS, isActive && CHIP_ACTIVE_CLASS, className)} {...props} />
);

interface TaskQuickChipsProps {
  rhythm: TaskRhythm;
  onRhythmChange: (rhythm: TaskRhythm) => void;
  planning: TaskPlanning;
  onPlanningChange: (planning: TaskPlanning) => void;
  dueDate?: string;
  onDueDateChange: (date: string | undefined) => void;
  importance: Importance;
  onImportanceChange: (importance: Importance) => void;
  projects: Project[];
  projectIds: string[];
  onToggleProject: (projectId: string) => void;
  isMoreOpen: boolean;
  onToggleMore: () => void;
}

export const TaskQuickChips: React.FC<TaskQuickChipsProps> = (props) => {
  const t = useT();
  const [isDateOpen, setIsDateOpen] = useState(false);
  const { planning, dueDate, importance } = props;
  const isWeekly = props.rhythm === TaskRhythm.Weekly;
  const selectedProjects = props.projects.filter((project) => props.projectIds.includes(project.id));

  const rhythmLabel = isWeekly
    ? [
        t('create.rhythm.weekly'),
        planning.weeklyMinutes ? formatDuration(planning.weeklyMinutes) : '',
        planning.timesPerWeek ? `${planning.timesPerWeek}×` : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : t('create.rhythm.once');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Chip isActive={isWeekly}>
            <RepeatIcon className="size-3.5" />
            {rhythmLabel}
          </Chip>
        </PopoverTrigger>
        <PopoverContent align="start" className={cn(POPOVER_CLASS, 'flex flex-col gap-3')}>
          <SegmentedControl
            label={t('create.rhythm')}
            options={[
              { value: TaskRhythm.Once, label: t('create.rhythm.once') },
              { value: TaskRhythm.Weekly, label: t('create.rhythm.weekly') },
            ]}
            value={props.rhythm}
            onChange={props.onRhythmChange}
            className="self-start"
          />
          <p className="max-w-72 text-xs text-magy-muted">
            {t(isWeekly ? 'create.rhythm.weeklyHint' : 'create.rhythm.onceHint')}
          </p>
          {isWeekly && <WeeklyAmountFields value={planning} onChange={props.onPlanningChange} />}
        </PopoverContent>
      </Popover>

      {!isWeekly && (
        <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
          <PopoverTrigger asChild>
            <Chip isActive={!!dueDate}>
              <CalendarIcon className="size-3.5" />
              {dueDate ? formatDateString(dueDate) : t('create.chip.date')}
            </Chip>
          </PopoverTrigger>
          <PopoverContent align="start" className={cn(POPOVER_CLASS, 'w-72 p-2')}>
            <Calendar
              mode="single"
              selected={dueDate ? new Date(`${dueDate}T00:00:00`) : undefined}
              onSelect={(date) => {
                if (!date) return;
                props.onDueDateChange(toDateString(date));
                setIsDateOpen(false);
              }}
            />
            {dueDate && (
              <Button type="button" variant="ghost" size="sm" onClick={() => props.onDueDateChange(undefined)} className="w-full text-magy-teal-text hover:text-magy-teal-text">
                {t('create.clearDate')}
              </Button>
            )}
          </PopoverContent>
        </Popover>
      )}

      <Popover>
        <PopoverTrigger asChild>
          <Chip isActive={importance !== NO_IMPORTANCE}>
            <span className={cn('size-2 rounded-full', IMPORTANCE_DOT_CLASS[importance])} />
            {t('create.chip.priority')}
            {importance !== NO_IMPORTANCE && ` ${importance}`}
          </Chip>
        </PopoverTrigger>
        <PopoverContent align="start" className={POPOVER_CLASS}>
          <ImportanceField value={importance} onChange={props.onImportanceChange} />
        </PopoverContent>
      </Popover>

      <ProjectPicker
        projects={props.projects}
        selectedIds={props.projectIds}
        onToggle={props.onToggleProject}
        trigger={
          <Chip isActive={selectedProjects.length > 0}>
            <FolderIcon className="size-3.5" />
            <span className="max-w-40 truncate">
              {selectedProjects.length === 0
                ? t('create.chip.project')
                : selectedProjects.map((project) => `${project.emoji} ${project.name}`).join(', ')}
            </span>
          </Chip>
        }
      />

      <Chip isActive={props.isMoreOpen} onClick={props.onToggleMore} aria-label={t('create.moreOptions')} title={t('create.moreOptions')}>
        <EllipsisIcon className="size-4" />
      </Chip>
    </div>
  );
};
