import React, { useState } from 'react';
import type { Project, ProjectColor } from '../types';
import { DEFAULT_PROJECT_EMOJI, PROJECT_COLORS, PROJECT_EMOJI_SUGGESTIONS, ProjectKind } from '../types';
import { ProjectDeadlineField } from './ProjectDeadlineField';
import { projectColorHex, useProjectStore } from '../store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/SegmentedControl';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';
import { cn } from '@/lib/utils';
import { PipetteIcon } from 'lucide-react';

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
  const [emoji, setEmoji] = useState(project?.emoji ?? DEFAULT_PROJECT_EMOJI);
  const [color, setColor] = useState<ProjectColor>(project?.color ?? 'violet');
  const [deadline, setDeadline] = useState<string | undefined>(project?.deadline);
  const [weeklyTargetHours, setWeeklyTargetHours] = useState(project?.weeklyTargetHours ?? 0);
  const [kind, setKind] = useState<ProjectKind>(project?.kind ?? ProjectKind.Project);
  const [nameError, setNameError] = useState(false);
  const isAreaKind = kind === ProjectKind.Area;
  const kindOptions = [
    { value: ProjectKind.Project, label: t('projects.kind.project') },
    { value: ProjectKind.Area, label: t('projects.kind.area') },
  ];
  const isCustomColor = !(PROJECT_COLORS as string[]).includes(color);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    const savedDeadline = isAreaKind ? undefined : deadline;
    if (project) {
      updateProject(project.id, {
        name: name.trim(),
        emoji: emoji.trim() || DEFAULT_PROJECT_EMOJI,
        color,
        deadline: savedDeadline,
        weeklyTargetHours,
        kind,
      });
    } else {
      addProject(name.trim(), emoji.trim() || DEFAULT_PROJECT_EMOJI, color, savedDeadline, weeklyTargetHours, kind);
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
        <div className="overflow-hidden rounded-lg border border-magy-border bg-magy-surface-2">
          <div className="h-1" style={{ backgroundColor: projectColorHex(color) }} />
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="text-2xl">{emoji.trim() || DEFAULT_PROJECT_EMOJI}</span>
            <span className="truncate font-heading text-magy-text">{name.trim() || t('projects.namePlaceholder')}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('projects.kind.label')}</label>
            <SegmentedControl
              label={t('projects.kind.label')}
              options={kindOptions}
              value={kind}
              onChange={setKind}
              className="w-fit"
            />
            <p className="text-xs text-magy-muted mt-1">
              {t(isAreaKind ? 'projects.kind.areaHint' : 'projects.kind.projectHint')}
            </p>
          </div>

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
            <label className="text-xs text-magy-muted mb-2 block">{t('projects.emojiLabel')}</label>
            <div className="flex flex-wrap items-center gap-1">
              {PROJECT_EMOJI_SUGGESTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setEmoji(option)}
                  className={cn(
                    'size-9 rounded-lg text-xl transition-colors cursor-pointer hover:bg-magy-surface-hover',
                    emoji === option && 'bg-magy-surface-2 ring-1 ring-magy-lime-primary'
                  )}
                >
                  {option}
                </button>
              ))}
              <Input
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                maxLength={4}
                aria-label={t('projects.emojiCustom')}
                title={t('projects.emojiCustom')}
                className="bg-magy-surface-2 border-magy-border text-magy-text w-16 h-9 text-center text-xl"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-2 block">{t('projects.colorLabel')}</label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setColor(option)}
                  aria-label={option}
                  className={cn(
                    'size-7 rounded-full transition-transform cursor-pointer',
                    color === option && 'ring-2 ring-offset-2 ring-offset-magy-surface ring-magy-lime-primary scale-110'
                  )}
                  style={{ backgroundColor: projectColorHex(option) }}
                />
              ))}
              <label
                title={t('projects.customColor')}
                style={isCustomColor ? { backgroundColor: color } : undefined}
                className={cn(
                  'relative size-7 rounded-full border border-magy-border bg-magy-surface-2 text-magy-muted flex items-center justify-center cursor-pointer',
                  isCustomColor && 'ring-2 ring-offset-2 ring-offset-magy-surface ring-magy-lime-primary scale-110'
                )}
              >
                {!isCustomColor && <PipetteIcon className="size-3.5" />}
                <input
                  type="color"
                  value={projectColorHex(color)}
                  onChange={(event) => setColor(event.target.value.toUpperCase())}
                  aria-label={t('projects.customColor')}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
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

          {!isAreaKind && (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('projects.deadline')}</label>
              <ProjectDeadlineField value={deadline} onChange={setDeadline} />
            </div>
          )}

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
