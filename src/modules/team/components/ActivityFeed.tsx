import React, { useMemo, useState } from 'react';
import { useTeamStore } from '../store/useTeamStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import type { ActivityEntry } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ActivityIcon, RotateCcwIcon } from 'lucide-react';

// #region Types

interface ActivityFeedProps {
  projectId: string;
}

// #endregion

// #region Internal helpers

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
        <p className="text-[0.6875rem] text-magy-muted">{when}</p>
      </div>
    </div>
  );
};

// #endregion

// #region Component

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ projectId }) => {
  const t = useT();
  const shared = useTeamStore((state) => state.sharedProjects.find((p) => p.id === projectId));
  const activity = useTeamStore((state) => state.activity);

  // Activity filters (UI-only — the live list itself is never narrowed on write).
  const [actionFilter, setActionFilter] = useState('ALL');
  const [actorFilter, setActorFilter] = useState('ALL');

  const filteredActivity = useMemo(
    () =>
      activity.filter(
        (entry) =>
          (actionFilter === 'ALL' || entry.action === actionFilter) &&
          (actorFilter === 'ALL' || entry.actorUid === actorFilter)
      ),
    [activity, actionFilter, actorFilter]
  );

  const actionOptions = useMemo(
    () => [...new Set(activity.map((entry) => entry.action))],
    [activity]
  );

  if (!shared) return null;

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
          <ActivityIcon className="size-4 text-magy-teal-primary" />
          {t('team.activityTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 flex flex-col gap-1 max-h-72 overflow-y-auto">
        {(actionOptions.length > 1 || (shared?.members.length ?? 0) > 1) && (
          <div className="grid grid-cols-2 gap-1.5 pb-1">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label={t('team.activityFilter.action')}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
            >
              <option value="ALL">{t('team.activityFilter.allActions')}</option>
              {actionOptions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
            <select
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              aria-label={t('team.activityFilter.member')}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
            >
              <option value="ALL">{t('team.activityFilter.allMembers')}</option>
              {(shared?.members ?? []).map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </div>
        )}
        {(actionFilter !== 'ALL' || actorFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setActionFilter('ALL');
              setActorFilter('ALL');
            }}
            className="flex items-center gap-1 text-xs text-magy-muted hover:text-magy-text cursor-pointer self-start pb-1"
          >
            <RotateCcwIcon className="size-3" />
            {t('team.activityFilter.reset')} ({filteredActivity.length}/{activity.length})
          </button>
        )}
        {filteredActivity.length === 0 ? (
          <p className="text-xs text-magy-muted">{t('team.activityEmpty')}</p>
        ) : (
          filteredActivity.map((entry) => <ActivityRow key={entry.id} entry={entry} />)
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
