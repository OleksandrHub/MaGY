import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import type { TaskType, TaskPriority, HabitRule, TimeBlock } from '../types';
import { toDateString, formatDateString } from '../dateUtils';
import { timeBlocksOverlap, totalBlockMinutes } from '../utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormError } from '@/components/ui/form-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { ProjectPicker } from './ProjectPicker';
import { TimeBlocksField } from './TimeBlocksField';
import { CalendarIcon, ChevronDownIcon } from 'lucide-react';
import { SegmentedControl } from '@/modules/calendar/components/SegmentedControl';
import { cn } from '@/lib/utils';
import { WorkloadKindField } from './WorkloadKindField';

const PRIORITY_OPTIONS: { value: TaskPriority; labelKey: string }[] = [
  { value: 'LOW', labelKey: 'create.priority.low' },
  { value: 'MEDIUM', labelKey: 'create.priority.medium' },
  { value: 'HIGH', labelKey: 'create.priority.high' },
];

interface CreateTaskModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialDueDate?: string;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  initialDueDate,
}) => {
  const t = useT();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value: boolean) => {
    if (controlledOnOpenChange) controlledOnOpenChange(value);
    else setInternalOpen(value);
  };
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('ONE_TIME');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [subtasks, setSubtasks] = useState<string[]>(['']);
  const [dueDate, setDueDate] = useState<string | undefined>(initialDueDate);
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) {
    setWasOpen(true);
    if (initialDueDate) setDueDate(initialDueDate);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(undefined);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(undefined);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [overloadWarning, setOverloadWarning] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isRest, setIsRest] = useState(false);

  const { addTask } = useTaskStore();
  const allTasks = useTaskStore((state) => state.tasks);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const todaysBlocks = allTasks
    .filter((task) => task.dueDate === todayStr && !task.isArchived && !task.skipped)
    .flatMap((task) =>
      (task.timeBlocks ?? [])
        .filter((block) => block.start && block.minutes > 0)
        .map((block) => ({ title: task.title, start: block.start, minutes: block.minutes }))
    );
  const projects = useProjectStore((state) => state.projects);
  const activeProjects = projects.filter((p) => !p.isArchived);

  const handleAddSubtaskInput = () => setSubtasks([...subtasks, '']);

  const handleSubtaskChange = (index: number, value: string) => {
    const updated = [...subtasks];
    updated[index] = value;
    setSubtasks(updated);
  };

  const handleTypeChange = (value: TaskType) => {
    setType(value);
    if (value === 'HABIT') setMoreOpen(true);
    if (value !== 'HABIT') setHabitRule(undefined);
  };

  const toggleProject = (id: string) => {
    setProjectIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const doSubmit = () => {
    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(title, type, priority, filteredSubtasks, dueDate, habitRule, projectIds, estimatedMinutes, timeBlocks, isRest);

    setTitle('');
    setType('ONE_TIME');
    setPriority('MEDIUM');
    setSubtasks(['']);
    setDueDate(undefined);
    setHabitRule(undefined);
    setProjectIds([]);
    setEstimatedMinutes(undefined);
    setTimeBlocks([]);
    setOverloadWarning(false);
    setOpen(false);
  };

  const newBlocks = timeBlocks.filter((block) => block.start && block.minutes > 0);
  const conflicts = newBlocks.filter((block) =>
    todaysBlocks.some((existing) => timeBlocksOverlap(block, existing))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);

    if (dueDate === todayStr && conflicts.length > 0) {
      setOverloadWarning(true);
      return;
    }
    doSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <DialogTrigger
          render={
            <Button className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold">
              {t('tasks.create')}
            </Button>
          }
        />
      )}

      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body p-6 sm:max-w-xl max-sm:inset-0 max-sm:top-0 max-sm:left-0 max-sm:translate-x-0 max-sm:translate-y-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:ring-0 max-sm:p-4 max-sm:pb-0 max-sm:content-start">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('create.title')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-2">
          <div>
            <Input
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder={t('create.titlePlaceholder')}
              aria-label={t('create.titleLabel')}
              aria-invalid={titleError}
              className={cn(
                'h-11 bg-magy-surface-2 border-magy-border text-base text-magy-text focus:border-magy-violet-primary',
                titleError && 'border-magy-error-text/70 focus:border-magy-error-text'
              )}
            />
            <FormError message={titleError ? t('create.titleRequired') : undefined} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('create.deadline')}</label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start bg-magy-surface-2 border-magy-border text-magy-text hover:bg-magy-surface-hover hover:text-magy-text font-body font-normal"
                  >
                    <CalendarIcon className="text-magy-lime-text" />
                    {dueDate ? formatDateString(dueDate) : t('create.pickDate')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2"
                >
                  <Calendar
                    mode="single"
                    selected={dueDate ? new Date(`${dueDate}T00:00:00`) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        setDueDate(toDateString(date));
                        setCalendarOpen(false);
                      }
                    }}
                  />
                  {dueDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDueDate(undefined)}
                      className="w-full text-magy-teal-text hover:text-magy-teal-text"
                    >
                      {t('create.clearDate')}
                    </Button>
                  )}
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('create.priorityLabel')}</label>
              <SegmentedControl
                options={PRIORITY_OPTIONS}
                value={priority}
                onChange={setPriority}
                stretch
                activeClassName="bg-magy-surface-hover! text-magy-text!"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
            <ProjectPicker
              projects={activeProjects}
              selectedIds={projectIds}
              onToggle={toggleProject}
            />
          </div>

          <button
            type="button"
            onClick={() => setMoreOpen((current) => !current)}
            aria-expanded={moreOpen}
            className="flex cursor-pointer items-center gap-1.5 self-start text-sm font-semibold text-magy-muted hover:text-magy-text"
          >
            <ChevronDownIcon className={cn('size-4 transition-transform', moreOpen && 'rotate-180')} />
            {t('create.moreOptions')}
          </button>

          {moreOpen && (
            <div className="flex flex-col gap-5 rounded-xl border border-magy-border bg-magy-surface-2/40 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-magy-muted mb-1 block">{t('create.typeLabel')}</label>
                  <select
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value as TaskType)}
                    className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
                  >
                    <option value="ONE_TIME">{t('create.type.oneTime')}</option>
                    <option value="EVENT_TRIGGERED">{t('create.type.event')}</option>
                    <option value="HABIT">{t('create.type.habit')}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-magy-muted mb-1 block">
                    {t('create.estimatedLabel')}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={estimatedMinutes ?? ''}
                    onChange={(e) =>
                      setEstimatedMinutes(e.target.value === '' ? undefined : Number(e.target.value))
                    }
                    placeholder="60"
                    title={t('create.estimatedHint')}
                    className="bg-magy-surface-2 border-magy-border text-magy-text text-sm"
                  />
                </div>
              </div>

              <WorkloadKindField isRest={isRest} onChange={setIsRest} />

              {type === 'HABIT' && <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />}

              <TimeBlocksField
                blocks={timeBlocks}
                onChange={setTimeBlocks}
                estimatedMinutes={estimatedMinutes}
              />

              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('create.subtasksLabel')}
                </label>
                {subtasks.map((st, index) => (
                  <Input
                    key={index}
                    value={st}
                    onChange={(e) => handleSubtaskChange(index, e.target.value)}
                    placeholder={t('create.stepPlaceholder', { n: index + 1 })}
                    className="bg-magy-surface-2 border-magy-border text-magy-text text-sm mb-2"
                  />
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAddSubtaskInput}
                  className="text-magy-teal-text text-xs hover:text-magy-teal-text p-0 h-auto"
                >
                  {t('create.addStep')}
                </Button>
              </div>
            </div>
          )}

          {overloadWarning && (
            <div className="p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning-text">
              <p className="font-bold mb-2">⚠️ {t('budget.softBarrier.title')}</p>
              <p className="mb-3">
                {t('budget.softBarrier.overlap', {
                  n: conflicts.length,
                  time: totalBlockMinutes(conflicts),
                })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={doSubmit}
                  className="bg-magy-warning! text-magy-dark-bg! hover:bg-yellow-400! font-bold"
                >
                  {t('budget.softBarrier.addAnyway')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setDueDate(
                      `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
                    );
                    setOverloadWarning(false);
                    doSubmit();
                  }}
                  className="text-magy-warning-text hover:text-magy-text"
                >
                  {t('budget.softBarrier.moveToTomorrow')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setOverloadWarning(false)}
                  className="text-magy-muted hover:text-magy-text"
                >
                  {t('budget.softBarrier.cancel')}
                </Button>
              </div>
            </div>
          )}

          <div className="mt-2 -mx-6 -mb-6 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:-mb-0 border-t border-magy-border bg-magy-surface px-6 max-sm:px-4 py-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button type="submit" className="w-full bg-magy-lime-primary! text-magy-dark-bg! font-bold">
              {t('create.submit')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
