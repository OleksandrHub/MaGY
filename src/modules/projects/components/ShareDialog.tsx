import React, { useState } from 'react';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import type { TeamRole } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RoleBadge } from '@/modules/team/components/ProjectMembers';
import { Share2Icon, UsersIcon, CrownIcon, ShieldIcon, EyeIcon, LockIcon, XIcon } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Firestore id of the project being shared (same as the local project id). */
  entityId: string;
  entityName: string;
}

/** Describes a role for the picker + badge (translated in the UI). */
const ROLE_OPTIONS: { value: TeamRole; icon: React.ReactNode; labelKey: string; hintKey: string }[] = [
  { value: 'OWNER', icon: <CrownIcon className="size-3.5" />, labelKey: 'team.role.owner', hintKey: 'team.role.ownerHint' },
  { value: 'MEMBER', icon: <ShieldIcon className="size-3.5" />, labelKey: 'team.role.member', hintKey: 'team.role.memberHint' },
  { value: 'VIEWER', icon: <EyeIcon className="size-3.5" />, labelKey: 'team.role.viewer', hintKey: 'team.role.viewerHint' },
];

export const ShareDialog: React.FC<ShareDialogProps> = ({ open, onOpenChange, entityId, entityName }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const shareProject = useTeamStore((state) => state.shareProject);
  const updateMember = useTeamStore((state) => state.updateMember);
  const removeMember = useTeamStore((state) => state.removeMember);
  const unshare = useTeamStore((state) => state.unshare);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);
  const project = useProjectStore((state) => state.projects.find((p) => p.id === entityId));

  const [selected, setSelected] = useState<Record<string, TeamRole>>({});
  const [sending, setSending] = useState(false);

  const shared = sharedProjects.find((p) => p.id === entityId);
  // Any owner manages the roster (a project can have several owners).
  const isOwner = shared?.roles[authUser?.uid ?? ''] === 'OWNER';
  const ownerCount = shared?.members.filter((m) => m.role === 'OWNER').length ?? 0;
  const existingMemberUids = new Set(shared?.members.map((m) => m.uid) ?? []);
  const availableFriends = friends.filter((friend) => !existingMemberUids.has(friend.uid));

  const handleShare = async () => {
    const chosen = friends.filter((friend) => selected[friend.uid]);
    if (chosen.length === 0 || !project) return;
    setSending(true);
    await shareProject(
      project,
      chosen.map((friend) => ({ user: friend, role: selected[friend.uid] }))
    );
    setSending(false);
    setSelected({});
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text flex items-center gap-2">
            <Share2Icon className="size-5 text-magy-violet-primary" />
            {t('team.shareTitle')}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-magy-muted -mt-2">{entityName}</p>

        {/* Current members (owner always present, others managed here) */}
        {shared && shared.members.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] uppercase text-magy-muted font-bold">
              {t('team.membersTitle')}
            </p>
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
                  {isProtectedOwner ? (
                    <span className="flex items-center gap-1.5 shrink-0" title={t('team.lastOwnerError')}>
                      <LockIcon className="size-3.5 text-magy-muted" />
                      <RoleBadge role={member.role} />
                    </span>
                  ) : isOwner ? (
                    <>
                      <select
                        value={member.role}
                        onChange={(e) =>
                          void updateMember(entityId, member.uid, e.target.value as TeamRole)
                        }
                        className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
                        aria-label={t('team.roleLabel')}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role.value} value={role.value}>
                            {t(role.labelKey)}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => void removeMember(entityId, member.uid)}
                        aria-label={t('team.removeMember')}
                        className="text-magy-error-text hover:text-magy-error-text shrink-0"
                      >
                        <XIcon className="size-3.5" />
                      </Button>
                    </>
                  ) : (
                    <RoleBadge role={member.role} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="h-px bg-magy-border" />

        {/* Add friends with a role */}
        {availableFriends.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <UsersIcon className="size-8 text-magy-violet-primary" />
            <p className="text-sm text-magy-muted">
              {shared ? t('team.noMoreFriends') : t('team.noFriends')}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] uppercase text-magy-muted font-bold">
              {t('team.addMembersTitle')}
            </p>
            {availableFriends.map((friend) => (
              <div
                key={friend.uid}
                className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-magy-text truncate">
                    {friend.displayName || friend.username || t('community.noName')}
                  </p>
                  <p className="text-[11px] text-magy-muted truncate">{friend.email}</p>
                </div>
                <select
                  value={selected[friend.uid] ?? 'VIEWER'}
                  onChange={(e) =>
                    setSelected((prev) => ({ ...prev, [friend.uid]: e.target.value as TeamRole }))
                  }
                  className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
                  aria-label={t('team.roleLabel')}
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>
                      {t(role.labelKey)}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={sending}
                  onClick={() => {
                    setSelected((prev) => ({ ...prev, [friend.uid]: prev[friend.uid] ?? 'VIEWER' }));
                  }}
                  className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
                >
                  {selected[friend.uid] ? '✓' : t('team.addMember')}
                </Button>
              </div>
            ))}

            <p className="text-[11px] text-magy-muted mt-1">
              {ROLE_OPTIONS.map((role) => (
                <span key={role.value} className="flex items-center gap-1">
                  {role.icon} <b>{t(role.labelKey)}</b> — {t(role.hintKey)}
                </span>
              ))}
            </p>
          </div>
        )}

        <DialogFooter className="mt-2">
          {isOwner && shared ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (confirm(t('team.unshareConfirm'))) {
                  void unshare(entityId);
                  onOpenChange(false);
                }
              }}
              className="text-magy-error-text hover:text-magy-error-text mr-auto"
            >
              {t('team.unshare')}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            disabled={sending || availableFriends.filter((f) => selected[f.uid]).length === 0}
            onClick={() => void handleShare()}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            {sending ? '…' : t('team.shareButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
