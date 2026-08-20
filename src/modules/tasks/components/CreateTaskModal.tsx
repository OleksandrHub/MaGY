import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import {
  useSettingsStore,
  capacityForDate,
} from '@/modules/settings/store/useSettingsStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import type { TaskType, TaskPriority, HabitRule } from '../types';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormError } from '@/components/ui/form-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateTaskModalProps {
  /** Controlled open state — the calendar uses this to create a task on a clicked day. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Pre-filled due date (YYYY-MM-DD) when opened from the calendar. */
  initialDueDate?: string;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  initialDueDate,
}) => {
  const t = useT();
  const [internalOpen, setInternalOpen] = useState(false);
  /** Controlled mode when `open` is passed; otherwise self-managed like before. */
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
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(undefined);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(undefined);
  const [scheduledTime, setScheduledTime] = useState<string | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);
  /** Soft Barrier: set when the new task would overload today's budget. */
  const [overloadWarning, setOverloadWarning] = useState(false);
  const [titleError, setTitleError] = useState(false);

  /**
   * Sync the preset date every time the dialog opens: the modal stays mounted
   * (the calendar renders it permanently), so useState(initialDueDate) alone
   * would read the prop only once and keep the stale value.
   */
  React.useEffect(() => {
    if (open && initialDueDate) setDueDate(initialDueDate);
  }, [open, initialDueDate]);

  const { addTask } = useTaskStore();
  const dayCapacity = useSettingsStore((state) => state.dayCapacity);
  const timeBudgetEnabled = useSettingsStore((state) => state.timeBudgetEnabled);
  const allTasks = useTaskStore((state) => state.tasks);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  /** Free focus budget in minutes for today: 24h minus this weekday's sleep/routines. */
  const todayCapacity = capacityForDate(dayCapacity, today);
  const budgetMinutes = Math.max(0, 24 - todayCapacity.sleepHours - todayCapacity.routineHours) * 60;
  /** Completed tasks count too — the day's load includes what was already done. */
  const plannedToday = allTasks
    .filter((task) => task.dueDate === todayStr)
    .reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);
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
    /** Recurrence formula applies to HABIT only. */
    if (value !== 'HABIT') setHabitRule(undefined);
  };

  const toggleProject = (id: string) => {
    setProjectIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  /** Actually creates the task and resets the form (used by the Soft Barrier flow). */
  const doSubmit = () => {
    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(title, type, priority, filteredSubtasks, dueDate, habitRule, projectIds, estimatedMinutes, scheduledTime);

    /** Reset the form and close the modal. */
    setTitle('');
    setType('ONE_TIME');
    setPriority('MEDIUM');
    setSubtasks(['']);
    setDueDate(undefined);
    setHabitRule(undefined);
    setProjectIds([]);
    setEstimatedMinutes(undefined);
    setScheduledTime(undefined);
    setOverloadWarning(false);
    setOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);

    /**
     * Soft Barrier (Time Budgeting): warn when the task is due today and its
     * estimated time would push today's planned load over the free budget.
     * Skipped entirely when the feature is disabled in Settings.
     */
    const wouldOverload =
      timeBudgetEnabled &&
      dueDate === todayStr &&
      estimatedMinutes !== undefined &&
      plannedToday + estimatedMinutes > budgetMinutes;
    if (wouldOverload) {
      setOverloadWarning(true);
      return;
    }
    doSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/** The trigger is only rendered in self-managed mode; the calendar drives the dialog directly. */}
      {controlledOpen === undefined && (
        <DialogTrigger
          render={
            <Button className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold mb-6">
              {t('tasks.create')}
            </Button>
          }
        />
      )}

      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('create.title')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.titleLabel')}</label>
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError && e.target.value.trim()) setTitleError(false);
              }}
              placeholder={t('create.titlePlaceholder')}
              aria-invalid={titleError}
              className={cn(
                'bg-magy-surface-2 border-magy-border text-magy-text focus:border-magy-violet-primary',
                titleError && 'border-magy-error-text/70 focus:border-magy-error-text'
              )}
            />
            <FormError message={titleError ? t('create.titleRequired') : undefined} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <label className="text-xs text-magy-muted mb-1 block">{t('create.priorityLabel')}</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                <option value="LOW">{t('create.priority.low')}</option>
                <option value="MEDIUM">{t('create.priority.medium')}</option>
                <option value="HIGH">{t('create.priority.high')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
            {activeProjects.length === 0 ? (
              <p className="text-xs text-magy-muted bg-magy-surface-2 rounded-md p-2">
                {t('create.noProject')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeProjects.map((project) => {
                  const selected = projectIds.includes(project.id);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => toggleProject(project.id)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-md text-sm border transition-colors cursor-pointer',
                        selected
                          ? 'bg-magy-violet-primary text-magy-dark-bg border-magy-violet-primary font-bold'
                          : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
                      )}
                    >
                      {project.emoji} {project.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {type === 'HABIT' && (
            <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />
          )}

          <div className="grid grid-cols-2 gap-3">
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
                className="bg-magy-surface-2 border-magy-border text-magy-text text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('create.timeLabel')}
              </label>
              <Input
                type="time"
                value={scheduledTime ?? ''}
                onChange={(e) => setScheduledTime(e.target.value || undefined)}
                className="bg-magy-surface-2 border-magy-border text-magy-text [color-scheme:dark]"
              />
            </div>
          </div>
          <p className="text-[11px] text-magy-muted -mt-2">{t('create.estimatedHint')}</p>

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

          {overloadWarning && (
            <div className="p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning-text">
              <p className="font-bold mb-2">⚠️ {t('budget.softBarrier.title')}</p>
              <p className="mb-3">
                {t('budget.softBarrier.description', {
                  planned: plannedToday + (estimatedMinutes ?? 0),
                  limit: budgetMinutes,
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
                    /** Move the task to tomorrow and create it. */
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

          <Button
            type="submit"
            className="bg-magy-violet-primary! hover:bg-magy-violet-secondary! text-magy-dark-bg! font-bold mt-2"
          >
            {t('create.submit')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
