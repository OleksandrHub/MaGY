import React, { useState } from 'react';
import type { GoalMilestone, GoalPeriod } from '@/types';
import { useGoalStore } from '../store/useGoalStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, formatDateString } from '@/modules/tasks/dateUtils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormError } from '@/components/ui/form-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MilestoneEditor } from './MilestoneEditor';
import { DEFAULT_PERIOD, GOAL_PERIODS, INPUT_CLASS } from '../types';
import type { GoalModalProps } from '../types';

// #region Component

export const GoalModal: React.FC<GoalModalProps> = ({ open, onOpenChange, goal }) => {
  const t = useT();
  const addGoal = useGoalStore((state) => state.addGoal);
  const updateGoal = useGoalStore((state) => state.updateGoal);
  const allProjects = useProjectStore((state) => state.projects);
  const projects = allProjects.filter((project) => !project.isArchived);

  const [title, setTitle] = useState(goal?.title ?? '');
  const [why, setWhy] = useState(goal?.why ?? '');
  const [period, setPeriod] = useState<GoalPeriod>(goal?.period ?? DEFAULT_PERIOD);
  const [targetDate, setTargetDate] = useState<string | undefined>(goal?.targetDate);
  const [projectIds, setProjectIds] = useState<string[]>(goal?.projectIds ?? []);
  const [milestones, setMilestones] = useState<GoalMilestone[]>(goal?.milestones ?? []);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [titleError, setTitleError] = useState(false);

  const toggleProject = (id: string) => {
    setProjectIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);

    const draft = {
      title: title.trim(),
      why: why.trim() || undefined,
      period,
      targetDate,
      projectIds,
      milestones,
    };

    if (goal) updateGoal(goal.id, draft);
    else addGoal(draft);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {goal ? t('goals.editTitle') : t('goals.newGoal')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('goals.titleLabel')}</label>
            <Input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (titleError && event.target.value.trim()) setTitleError(false);
              }}
              placeholder={t('goals.titlePlaceholder')}
              aria-invalid={titleError}
              className={cn(
                INPUT_CLASS,
                titleError && 'border-magy-error-text/70 focus:border-magy-error-text'
              )}
            />
            <FormError message={titleError ? t('goals.titleRequired') : undefined} />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('goals.whyLabel')}</label>
            <Input
              value={why}
              onChange={(event) => setWhy(event.target.value)}
              placeholder={t('goals.whyPlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-2 block">{t('goals.periodLabel')}</label>
            <div className="flex gap-2 flex-wrap">
              {GOAL_PERIODS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPeriod(option.value)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm cursor-pointer transition-colors',
                    period === option.value
                      ? 'border-magy-lime-primary bg-magy-surface-2 text-magy-lime-text'
                      : 'border-magy-border text-magy-muted hover:text-magy-text'
                  )}
                >
                  <span>{option.emoji}</span>
                  {t(option.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('goals.targetDate')}</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start bg-magy-surface-2 border-magy-border text-magy-text hover:bg-magy-surface-hover hover:text-magy-text font-body font-normal"
                >
                  <CalendarIcon className="text-magy-lime-text" />
                  {targetDate ? formatDateString(targetDate) : t('goals.noTargetDate')}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2"
              >
                <Calendar
                  mode="single"
                  selected={targetDate ? new Date(`${targetDate}T00:00:00`) : undefined}
                  onSelect={(date) => {
                    if (!date) return;
                    setTargetDate(toDateString(date));
                    setCalendarOpen(false);
                  }}
                />
                {targetDate && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setTargetDate(undefined)}
                    className="w-full text-magy-teal-text hover:text-magy-teal-text"
                  >
                    {t('goals.clearTargetDate')}
                  </Button>
                )}
              </PopoverContent>
            </Popover>
          </div>

          <MilestoneEditor milestones={milestones} onChange={setMilestones} />

          <div>
            <label className="text-xs text-magy-muted mb-2 block">{t('goals.projectsLabel')}</label>
            {projects.length === 0 ? (
              <p className="text-xs text-magy-muted">{t('goals.noProjectsToLink')}</p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto pr-1">
                {projects.map((project) => {
                  const selected = projectIds.includes(project.id);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => toggleProject(project.id)}
                      className={cn(
                        'flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-sm cursor-pointer transition-colors text-left',
                        selected
                          ? 'border-magy-lime-primary bg-magy-surface-2'
                          : 'border-magy-border text-magy-muted hover:text-magy-text'
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span>{project.emoji}</span>
                        <span className="truncate">{project.name}</span>
                      </span>
                      {selected && <CheckIcon className="size-4 shrink-0 text-magy-lime-primary" />}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-magy-muted mt-1.5">{t('goals.progressHint')}</p>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="submit"
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {t('goals.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
