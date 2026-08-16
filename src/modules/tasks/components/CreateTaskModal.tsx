import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import type { TaskType, TaskPriority, HabitRule } from '../types';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { CalendarIcon } from 'lucide-react';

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
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  /**
   * Sync the preset date every time the dialog opens: the modal stays mounted
   * (the calendar renders it permanently), so useState(initialDueDate) alone
   * would read the prop only once and keep the stale value.
   */
  React.useEffect(() => {
    if (open && initialDueDate) setDueDate(initialDueDate);
  }, [open, initialDueDate]);

  const { addTask } = useTaskStore();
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(title, type, priority, filteredSubtasks, dueDate, habitRule, projectId, estimatedMinutes);

    /** Reset the form and close the modal. */
    setTitle('');
    setType('ONE_TIME');
    setPriority('MEDIUM');
    setSubtasks(['']);
    setDueDate(undefined);
    setHabitRule(undefined);
    setProjectId(undefined);
    setEstimatedMinutes(undefined);
    setOpen(false);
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
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('create.titlePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text focus:border-magy-violet-primary"
            />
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
            <select
              value={projectId ?? ''}
              onChange={(e) => setProjectId(e.target.value === '' ? undefined : e.target.value)}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
            >
              <option value="">{t('create.noProject')}</option>
              {activeProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.emoji} {project.name}
                </option>
              ))}
            </select>
          </div>

          {type === 'HABIT' && (
            <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />
          )}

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
              placeholder="90"
              className="bg-magy-surface-2 border-magy-border text-magy-text text-sm"
            />
            <p className="text-[11px] text-magy-muted mt-1">{t('create.estimatedHint')}</p>
          </div>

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
