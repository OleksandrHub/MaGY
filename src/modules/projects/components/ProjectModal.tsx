import React, { useState } from 'react';
import type { Project, ProjectColor } from '../types';
import { PROJECT_COLOR_HEX, useProjectStore } from '../store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, formatDateString } from '@/modules/tasks/dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const COLOR_OPTIONS: ProjectColor[] = ['lime', 'violet', 'teal', 'warning', 'error'];

interface ProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Existing project for editing; undefined when creating a new one.
  project?: Project;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ open, onOpenChange, project }) => {
  const t = useT();
  const addProject = useProjectStore((state) => state.addProject);
  const updateProject = useProjectStore((state) => state.updateProject);

  const [name, setName] = useState(project?.name ?? '');
  const [emoji, setEmoji] = useState(project?.emoji ?? '📁');
  const [color, setColor] = useState<ProjectColor>(project?.color ?? 'violet');
  const [deadline, setDeadline] = useState<string | undefined>(project?.deadline);
  const [weeklyTargetHours, setWeeklyTargetHours] = useState(project?.weeklyTargetHours ?? 0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [nameError, setNameError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (project) {
      updateProject(project.id, { name: name.trim(), emoji: emoji.trim() || '📁', color, deadline, weeklyTargetHours });
    } else {
      addProject(name.trim(), emoji.trim() || '📁', color, deadline, weeklyTargetHours);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {project ? t('projects.editTitle') : t('projects.newProject')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('projects.nameLabel')}</label>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError && e.target.value.trim()) setNameError(false);
              }}
              placeholder={t('projects.namePlaceholder')}
              aria-invalid={nameError}
              className={cn(
                'bg-magy-surface-2 border-magy-border text-magy-text',
                nameError && 'border-magy-error-text/70 focus:border-magy-error-text'
              )}
            />
            <FormError message={nameError ? t('projects.nameRequired') : undefined} />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('projects.emojiLabel')}</label>
            <Input
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              maxLength={4}
              className="bg-magy-surface-2 border-magy-border text-magy-text w-24 text-center text-xl"
            />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-2 block">{t('projects.colorLabel')}</label>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setColor(option)}
                  aria-label={option}
                  className={cn(
                    'w-8 h-8 rounded-full transition-transform cursor-pointer',
                    color === option && 'ring-2 ring-offset-2 ring-offset-magy-surface ring-magy-lime-primary scale-110'
                  )}
                  style={{ backgroundColor: PROJECT_COLOR_HEX[option] }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('projects.weeklyTarget')}</label>
            <div className="flex items-center gap-2">
              <DraftNumberInput
                value={weeklyTargetHours}
                onChange={setWeeklyTargetHours}
                min={0}
                max={168}
                step={0.5}
                aria-label={t('projects.weeklyTarget')}
                className="w-24 bg-magy-surface-2 border-magy-border text-magy-text"
              />
              <span className="text-xs text-magy-muted">{t('projects.weeklyTargetHint')}</span>
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('projects.deadline')}</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start bg-magy-surface-2 border-magy-border text-magy-text hover:bg-magy-surface-hover hover:text-magy-text font-body font-normal"
                >
                  <CalendarIcon className="text-magy-lime-text" />
                  {deadline ? formatDateString(deadline) : t('projects.noDeadline')}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2">
                <Calendar
                  mode="single"
                  selected={deadline ? new Date(`${deadline}T00:00:00`) : undefined}
                  onSelect={(date) => {
                    if (date) {
                      setDeadline(toDateString(date));
                      setCalendarOpen(false);
                    }
                  }}
                />
                {deadline && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeadline(undefined)}
                    className="w-full text-magy-teal-text hover:text-magy-teal-text"
                  >
                    {t('projects.clearDeadline')}
                  </Button>
                )}
              </PopoverContent>
            </Popover>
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
              {t('projects.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
