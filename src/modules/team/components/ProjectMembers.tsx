import React, { useMemo } from 'react';
import { useTeamStore } from '../store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import type { TeamRole } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CrownIcon, ShieldIcon, EyeIcon, LockIcon, PlusIcon, XIcon } from 'lucide-react';

// #region Types

interface ProjectMembersProps {
  projectId: string;
  /** Opens the share dialog (adding members), owned by the projects module. */
  onAddMembers: () => void;
}

// #endregion

// #region Component

export const RoleBadge: React.FC<{ role: TeamRole }> = ({ role }) => {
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

const ROLE_VALUES: TeamRole[] = ['OWNER', 'MEMBER', 'VIEWER'];

export const ProjectMembers: React.FC<ProjectMembersProps> = ({ projectId, onAddMembers }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const shared = useTeamStore((state) => state.sharedProjects.find((p) => p.id === projectId));
  const updateMember = useTeamStore((state) => state.updateMember);
  const removeMember = useTeamStore((state) => state.removeMember);

  const ownerCount = useMemo(
    () => (shared?.members ?? []).filter((m) => m.role === 'OWNER').length,
    [shared]
  );

  if (!shared) return null;

  const myRole = shared.roles[authUser?.uid ?? ''];
  const canManage = myRole === 'OWNER';

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg font-heading text-magy-violet-text">
            {t('team.membersTitle')} · {shared.members.length}
          </CardTitle>
          {canManage && (
            <Button
              size="sm"
              onClick={onAddMembers}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              <PlusIcon className="size-4" />
              {t('team.addMember')}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-6 flex flex-col gap-2">
        {shared.members.map((member) => {
          const isSelf = member.uid === authUser?.uid;
          // The last owner keeps the crown: no demote, no remove.
          const isProtectedOwner = member.role === 'OWNER' && ownerCount <= 1;
          return (
            <div
              key={member.uid}
              className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
            >
              <span className="text-lg shrink-0">{member.avatarEmoji}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-magy-text truncate">
                  {member.displayName}
                  {isSelf && <span className="text-magy-muted"> ({t('team.you')})</span>}
                </p>
                <p className="text-[11px] text-magy-muted truncate">{member.email}</p>
              </div>
              {canManage && !isProtectedOwner ? (
                <>
                  <select
                    value={member.role}
                    onChange={(e) =>
                      void updateMember(projectId, member.uid, e.target.value as TeamRole)
                    }
                    className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-xs text-magy-text shrink-0"
                    aria-label={t('team.roleLabel')}
                  >
                    {ROLE_VALUES.map((role) => (
                      <option key={role} value={role}>
                        {t(`team.role.${role.toLowerCase()}`)}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => void removeMember(projectId, member.uid)}
                    aria-label={t('team.removeMember')}
                    className="text-magy-error-text hover:text-magy-error-text shrink-0"
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </>
              ) : (
                <span className="flex items-center gap-1.5 shrink-0">
                  {isProtectedOwner && canManage && (
                    <LockIcon
                      className="size-3.5 text-magy-muted"
                      aria-label={t('team.lastOwnerError')}
                    />
                  )}
                  <RoleBadge role={member.role} />
                </span>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

// #endregion
