import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import type { TaskPlanning } from '../types';
import { DEFAULT_IMPORTANCE, priorityOfImportance } from '../importance';
import type { Importance } from '../importance';
import { ImportanceField } from './ImportanceField';
import { PlanningFields } from './PlanningFields';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormError } from '@/components/ui/form-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ProjectPicker } from './ProjectPicker';
import { CalendarIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WorkloadKindField } from './WorkloadKindField';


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
  const [importance, setImportance] = useState<Importance>(DEFAULT_IMPORTANCE);
  const [planning, setPlanning] = useState<TaskPlanning>({});
  const [subtasks, setSubtasks] = useState<string[]>(['']);
  const [dueDate, setDueDate] = useState<string | undefined>(initialDueDate);
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) {
    setWasOpen(true);
    if (initialDueDate) setDueDate(initialDueDate);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isRest, setIsRest] = useState(false);

  const { addTask } = useTaskStore();
  const projects = useProjectStore((state) => state.projects);
  const activeProjects = projects.filter((p) => !p.isArchived);

  const handleAddSubtaskInput = () => setSubtasks([...subtasks, '']);

  const handleSubtaskChange = (index: number, value: string) => {
    const updated = [...subtasks];
    updated[index] = value;
    setSubtasks(updated);
  };



  const toggleProject = (id: string) => {
    setProjectIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const doSubmit = () => {
    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(title, priorityOfImportance(importance), filteredSubtasks, dueDate, projectIds, undefined, isRest, { importance, ...planning });

    setTitle('');
    setImportance(DEFAULT_IMPORTANCE);
    setPlanning({});
    setSubtasks(['']);
    setDueDate(undefined);
    setProjectIds([]);
    setOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);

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

            <ImportanceField value={importance} onChange={setImportance} />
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
              <PlanningFields value={planning} onChange={setPlanning} />

              <WorkloadKindField isRest={isRest} onChange={setIsRest} />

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
