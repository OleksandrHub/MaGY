import React from 'react';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ANONYMOUS_AVATAR_EMOJI } from '@/utils/ui';
import { truncateText } from '@/utils/format';
import { useT } from '@/i18n/useI18nStore';
import { Badge } from '@/components/ui/badge';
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

const PRIORITY_BADGES: Record<TaskPriority, { labelKey: string; className: string }> = {
  HIGH: { labelKey: 'create.priority.high', className: 'bg-magy-error! text-magy-dark-bg! font-bold' },
  MEDIUM: { labelKey: 'create.priority.medium', className: 'bg-magy-warning! text-magy-dark-bg! font-bold' },
  LOW: { labelKey: 'create.priority.low', className: 'bg-magy-surface-2 text-magy-muted border border-magy-border' },
};

const MAX_VISIBLE_PROJECTS = 2;

// #endregion

// #region Component

const DueDateBadge: React.FC<{ task: Task; dueDate: string }> = ({ task, dueDate }) => {
  const t = useT();
  const today = todayDateString();
  const open = !task.isCompleted;
  const isOverdue = dueDate < today;
  const isDueToday = dueDate === today;

  const className =
    open && isOverdue
      ? 'bg-magy-error! text-magy-dark-bg! font-bold'
      : open && isDueToday
        ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold'
        : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40';

  return (
    <Badge className={className}>
      {open && isOverdue ? '⚠️ ' : ''}
      {open && isDueToday ? t('task.dueToday') : ''}
      {formatShortDateString(dueDate)}
    </Badge>
  );
};

// The badge row under the card title: date, projects, estimate, habit rule,
// streak, status, assignee, type and priority.
export const TaskBadges: React.FC<{ task: Task }> = ({ task }) => {
  const t = useT();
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
  const priority = PRIORITY_BADGES[task.priority];

  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
      {task.dueDate && <DueDateBadge task={task} dueDate={task.dueDate} />}
      {projects.slice(0, MAX_VISIBLE_PROJECTS).map((project) => (
        <Badge
          key={project.id}
          className="bg-magy-surface-2 text-magy-muted border max-w-[160px] truncate"
          style={{ borderColor: PROJECT_COLOR_HEX[project.color] }}
          title={project.name}
        >
          {project.emoji} {truncateText(project.name)}
        </Badge>
      ))}
      {hiddenProjects.length > 0 && (
        <Badge
          className="bg-magy-surface-2 text-magy-muted border border-magy-border"
          title={hiddenProjects.map((p) => `${p.emoji} ${p.name}`).join(', ')}
        >
          +{hiddenProjects.length}
        </Badge>
      )}
      {task.estimatedMinutes ? (
        <Badge
          className="bg-magy-surface-2 text-magy-muted border border-magy-teal-primary/40"
          title={t('task.estimatedTitle', { min: task.estimatedMinutes })}
        >
          ⏱ {t('task.estimatedMinutes', { n: task.estimatedMinutes })}
        </Badge>
      ) : null}
      {task.habitRule && (
        <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold max-w-[160px] truncate">
          {habitRuleLabel(task.habitRule)}
        </Badge>
      )}
      {task.streak && task.streak >= 2 && (
        <Badge
          className="bg-magy-warning! text-magy-dark-bg! font-bold"
          title={t('task.streak.title', { count: task.streak })}
        >
          🔥 {task.streak}
        </Badge>
      )}
      {task.type === 'ONE_TIME' && getOneTimeStatus(task) === 'IN_PROGRESS' && (
        <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">
          ⏳ {t('task.inProgress')}
        </Badge>
      )}
      {showAssignee && task.assigneeName && (
        <Badge
          className="bg-magy-surface-2 text-magy-text border border-magy-violet-primary/40 max-w-[160px] truncate"
          title={t('task.assigneeTitle', { name: task.assigneeName })}
        >
          {assigneeEmoji ?? ANONYMOUS_AVATAR_EMOJI} {truncateText(task.assigneeName)}
        </Badge>
      )}
      <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">
        {t(TYPE_LABELS[task.type])}
      </Badge>
      <Badge className={priority.className}>{t(priority.labelKey)}</Badge>
    </div>
  );
};

// #endregion
