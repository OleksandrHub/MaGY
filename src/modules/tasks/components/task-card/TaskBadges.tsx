import React from 'react';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ANONYMOUS_AVATAR_EMOJI } from '@/utils/ui';
import { truncateText } from '@/utils/format';
import { useT } from '@/i18n/useI18nStore';
import { useCustomization } from '@/hooks/useCustomization';
import { TASKS_CUSTOMIZATION } from '../../customization';
import { cn } from '@/lib/utils';
import { formatShortDateString, todayDateString } from '../../dateUtils';
import { habitRuleLabel } from '../../habitRule';
import type { Task, TaskPriority } from '../../types';
import { getOneTimeStatus } from './oneTimeStatus';
import { useTaskProjects } from './useTaskProjects';

// #region Constants

const TYPE_LABELS: Record<Task['type'], string> = {
  ONE_TIME: 'create.type.oneTime',
  EVENT_TRIGGERED: 'create.type.event',
  HABIT: 'create.type.habit',
};

const PRIORITY_CHIPS: Record<TaskPriority, { labelKey: string; dot: string }> = {
  HIGH: { labelKey: 'create.priority.high', dot: 'bg-magy-error' },
  MEDIUM: { labelKey: 'create.priority.medium', dot: 'bg-magy-warning' },
  LOW: { labelKey: 'create.priority.low', dot: 'bg-magy-muted' },
};

const MAX_VISIBLE_PROJECTS = 2;

const CHIP_BASE =
  'inline-flex h-6 max-w-[180px] shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap';

const CHIP_TONES = {
  neutral: 'border-magy-border bg-magy-surface-2 text-magy-muted',
  accent: 'border-magy-lime-primary/40 bg-magy-lime-primary/15 text-magy-lime-text',
  danger: 'border-magy-error/40 bg-magy-error/15 text-magy-error-text',
  warning: 'border-magy-warning/40 bg-magy-warning/15 text-magy-warning-text',
  info: 'border-magy-teal-primary/40 bg-magy-teal-primary/15 text-magy-teal-text',
} as const;

// #endregion

// #region Component

interface ChipProps {
  tone?: keyof typeof CHIP_TONES;
  title?: string;
  children: React.ReactNode;
}

const Chip: React.FC<ChipProps> = ({ tone = 'neutral', title, children }) => (
  <span className={cn(CHIP_BASE, CHIP_TONES[tone])} title={title}>
    <span className="truncate">{children}</span>
  </span>
);

const DueDateBadge: React.FC<{ task: Task; dueDate: string }> = ({ task, dueDate }) => {
  const t = useT();
  const today = todayDateString();
  const open = !task.isCompleted;
  const isOverdue = open && dueDate < today;
  const isDueToday = open && dueDate === today;
  const tone = isOverdue ? 'danger' : isDueToday ? 'accent' : 'neutral';

  return (
    <Chip tone={tone}>
      {isDueToday ? `${t('task.dueToday').trim()} · ` : ''}
      {formatShortDateString(dueDate)}
    </Chip>
  );
};

export const TaskBadges: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
  const { values } = useCustomization(TASKS_CUSTOMIZATION);
  const projects = useTaskProjects(task);
  const communityEnabled = useCommunityEnabled();
  const showAssignee = communityEnabled && !!task.assigneeUid && !!task.assigneeName;
  const assigneeEmoji = useCommunityStore((state) => {
    if (!showAssignee) return undefined;
    const profile =
      state.friends.find((f) => f.uid === task.assigneeUid) ??
      (state.profile?.uid === task.assigneeUid ? state.profile : undefined);
    return profile?.avatarEmoji;
  });
  const hiddenProjects = projects.slice(MAX_VISIBLE_PROJECTS);
  const priority = PRIORITY_CHIPS[task.priority];

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {values.showPriority && (
        <span className={cn(CHIP_BASE, CHIP_TONES.neutral)}>
          <span className={cn('size-2 rounded-full', priority.dot)} />
          {t(priority.labelKey)}
        </span>
      )}
      {task.dueDate && <DueDateBadge task={task} dueDate={task.dueDate} />}
      {task.streak && task.streak >= 1 ? (
        <Chip tone="warning" title={t('task.streak.title', { count: task.streak })}>
          🔥 {task.streak}
        </Chip>
      ) : null}
      {task.habitRule && <Chip>{habitRuleLabel(task.habitRule)}</Chip>}
      {values.showEstimate && task.estimatedMinutes ? (
        <Chip title={t('task.estimatedTitle', { min: task.estimatedMinutes })}>
          ⏱ {t('task.estimatedMinutes', { n: task.estimatedMinutes })}
        </Chip>
      ) : null}
      {task.type === 'ONE_TIME' && getOneTimeStatus(task) === 'IN_PROGRESS' && (
        <Chip tone="info">⏳ {t('task.inProgress')}</Chip>
      )}
      {values.showProjects && projects.slice(0, MAX_VISIBLE_PROJECTS).map((project) => (
        <span key={project.id} className={cn(CHIP_BASE, CHIP_TONES.neutral)} title={project.name}>
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: PROJECT_COLOR_HEX[project.color] }}
          />
          <span className="truncate">
            {project.emoji} {truncateText(project.name)}
          </span>
        </span>
      ))}
      {values.showProjects && hiddenProjects.length > 0 && (
        <Chip title={hiddenProjects.map((p) => `${p.emoji} ${p.name}`).join(', ')}>
          +{hiddenProjects.length}
        </Chip>
      )}
      {showAssignee && task.assigneeName && (
        <Chip title={t('task.assigneeTitle', { name: task.assigneeName })}>
          {assigneeEmoji ?? ANONYMOUS_AVATAR_EMOJI} {truncateText(task.assigneeName)}
        </Chip>
      )}
      {values.showType && <Chip>{t(TYPE_LABELS[task.type])}</Chip>}
    </div>
  );
};

// #endregion
