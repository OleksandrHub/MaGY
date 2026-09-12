import React, { useEffect } from 'react';
import { useTeamStore } from '../store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import type { ActivityEntry } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { CrownIcon, ShieldIcon, EyeIcon, ActivityIcon } from 'lucide-react';

interface TeamPanelProps {
  projectId: string;
}

/** Renders an activity entry with its actor avatar and translated text. */
const ActivityRow: React.FC<{ entry: ActivityEntry }> = ({ entry }) => {
  const t = useT();
  const actionKey =
    entry.action === 'TASK_COMPLETED'
      ? 'team.activity.taskCompleted'
      : entry.action === 'TASK_CREATED'
        ? 'team.activity.taskCreated'
        : entry.action === 'MEMBER_ADDED'
          ? 'team.activity.memberAdded'
          : entry.action === 'ROLE_CHANGED'
            ? 'team.activity.roleChanged'
            : entry.action === 'MEMBER_REMOVED'
              ? 'team.activity.memberRemoved'
              : entry.action === 'PROJECT_SHARED'
                ? 'team.activity.projectShared'
                : 'team.activity.generic';

  const language = useI18nStore((state) => state.language);
  const date = new Date(entry.at);
  const when = date.toLocaleString(language === 'uk' ? 'uk-UA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className="text-lg shrink-0 leading-none">{entry.actorEmoji || '🙂'}</span>
      <div className="min-w-0">
        <p className="text-xs text-magy-text">
          <b>{entry.actorName}</b> {t(actionKey, { entity: entry.entityName })}
        </p>
        <p className="text-[10px] text-magy-muted">{when}</p>
      </div>
    </div>
  );
};

/** Role badge with icon. */
const RoleBadge: React.FC<{ role: 'OWNER' | 'MEMBER' | 'VIEWER' }> = ({ role }) => {
  const t = useT();
  if (role === 'OWNER') {
    return (
      <span className="flex items-center gap-1 text-xs font-bold text-magy-warning-text shrink-0">
        <CrownIcon className="size-3.5" />
        {t('team.role.owner')}
      </span>
    );
  }
  if (role === 'MEMBER') {
    return (
      <span className="flex items-center gap-1 text-xs font-bold text-magy-teal-text shrink-0">
        <ShieldIcon className="size-3.5" />
        {t('team.role.member')}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs font-bold text-magy-muted shrink-0">
      <EyeIcon className="size-3.5" />
      {t('team.role.viewer')}
    </span>
  );
};

/**
 * Team panel shown inside a shared project's detail view: members with their
 * roles plus the live activity feed. The mirrored tasks are rendered inline
 * so any member can complete a task right from the feed page.
 */
export const TeamPanel: React.FC<TeamPanelProps> = ({ projectId }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const shared = useTeamStore((state) => state.sharedProjects.find((p) => p.id === projectId));
  const activity = useTeamStore((state) => state.activity);
  const mirrorTasks = useTeamStore((state) => state.mirrorTasks);
  const toggleMirrorTask = useTeamStore((state) => state.toggleMirrorTask);
  const subscribeProject = useTeamStore((state) => state.subscribeProject);
  const unsubscribeProject = useTeamStore((state) => state.unsubscribeProject);

  useEffect(() => {
    subscribeProject(projectId);
    return () => unsubscribeProject();
  }, [projectId, subscribeProject, unsubscribeProject]);

  if (!shared) return null;

  const myRole = shared.roles[authUser?.uid ?? ''];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Members */}
      <Card className="bg-magy-surface border-magy-border text-magy-text">
        <CardHeader>
          <CardTitle className="text-lg font-heading text-magy-violet-text">
            {t('team.membersTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 flex flex-col gap-2">
          {shared.members.map((member) => (
            <div
              key={member.uid}
              className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
            >
              <span className="text-lg shrink-0">{member.avatarEmoji}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-magy-text truncate">
                  {member.displayName}
                  {member.uid === authUser?.uid && (
                    <span className="text-magy-muted"> ({t('team.you')})</span>
                  )}
                </p>
                <p className="text-[11px] text-magy-muted truncate">{member.email}</p>
              </div>
              <RoleBadge role={member.role} />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Activity feed */}
      <Card className="bg-magy-surface border-magy-border text-magy-text">
        <CardHeader>
          <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
            <ActivityIcon className="size-4 text-magy-teal-primary" />
            {t('team.activityTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 flex flex-col gap-1 max-h-72 overflow-y-auto">
          {activity.length === 0 ? (
            <p className="text-xs text-magy-muted">{t('team.activityEmpty')}</p>
          ) : (
            activity.map((entry) => <ActivityRow key={entry.id} entry={entry} />)
          )}
        </CardContent>
      </Card>

      {/* Mirrored tasks — quick completion for every member */}
      {mirrorTasks.length > 0 && (
        <Card className="bg-magy-surface border-magy-border text-magy-text lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('team.tasksTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 flex flex-col gap-1.5">
            {mirrorTasks.map((task) => (
              <div key={task.id} className="flex items-center gap-2">
                <Checkbox
                  checked={task.isCompleted}
                  disabled={myRole === 'VIEWER'}
                  onCheckedChange={() => void toggleMirrorTask(projectId, task.id)}
                  className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary! data-[state=checked]:text-magy-dark-bg!"
                />
                <span
                  className={`text-sm font-body flex-1 ${task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'}`}
                >
                  {task.title}
                </span>
                {task.dueDate && (
                  <span className="text-[11px] text-magy-muted shrink-0">{task.dueDate}</span>
                )}
                {task.assigneeName && (
                  <span className="text-[11px] text-magy-violet-text shrink-0">
                    👤 {task.assigneeName}
                  </span>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
