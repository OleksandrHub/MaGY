import React, { useState } from 'react';
import type { Task, HabitRule } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { Trash2Icon, CalendarIcon } from 'lucide-react';

interface EditTaskModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SubtaskDraft {
  id: string;
  title: string;
  isCompleted: boolean;
}

export const EditTaskModal: React.FC<EditTaskModalProps> = ({ task, open, onOpenChange }) => {
  const { updateTask } = useTaskStore();
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const activeProjects = projects.filter((p) => !p.isArchived);

  const [title, setTitle] = useState(task.title);
  const [projectId, setProjectId] = useState<string | undefined>(task.projectId);
  const [dueDate, setDueDate] = useState<string | undefined>(task.dueDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(task.estimatedMinutes);
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(task.habitRule);
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>(
    task.subtasks.map((st) => ({ id: st.id, title: st.title, isCompleted: st.isCompleted }))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filteredSubtasks = subtasks
      .filter((st) => st.title.trim() !== '')
      .map((st, index) => ({
        id: st.id,
        title: st.title.trim(),
        isCompleted: st.isCompleted,
        order: index + 1,
      }));

    updateTask(task.id, {
      title: title.trim(),
      projectId,
      dueDate,
      estimatedMinutes,
      subtasks: filteredSubtasks,
      habitRule: task.type === 'HABIT' ? habitRule : undefined,
    });

    onOpenChange(false);
  };

  const handleSubtaskChange = (id: string, value: string) => {
    setSubtasks((prev) => prev.map((st) => (st.id === id ? { ...st, title: value } : st)));
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((st) => st.id !== id));
  };

  const handleAddSubtask = () => {
    setSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: '', isCompleted: false }]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('edit.title')}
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

          {task.type === 'HABIT' && (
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
              className="bg-magy-surface-2 border-magy-border text-magy-text text-sm w-32"
            />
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
            {subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 mb-2">
                <Input
                  value={st.title}
                  onChange={(e) => handleSubtaskChange(st.id, e.target.value)}
                  placeholder={t('create.stepPlaceholder', { n: 1 })}
                  className="bg-magy-surface-2 border-magy-border text-magy-text text-sm flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveSubtask(st.id)}
                  aria-label={t('edit.removeSubtask.aria')}
                  className="text-magy-error-text hover:text-magy-error-text"
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddSubtask}
              className="text-magy-teal-text text-xs hover:text-magy-teal-text p-0 h-auto"
            >
              {t('create.addStep')}
            </Button>
          </div>

          <Button
            type="submit"
            className="bg-magy-violet-primary! hover:bg-magy-violet-secondary! text-magy-dark-bg! font-bold mt-2"
          >
            {t('edit.save')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
