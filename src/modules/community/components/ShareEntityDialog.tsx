import React, { useState } from 'react';
import type { ShareEntityType, SharePermission } from '@/types';
import { useCommunityStore } from '../store/useCommunityStore';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Share2Icon, ShieldIcon, EyeIcon, UsersIcon } from 'lucide-react';

interface ShareEntityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Which kind of entity is being shared. */
  entityType: ShareEntityType;
  /** Local id of the entity (task/note/goal id or project id). */
  entityId: string;
  /** Denormalized title stored in the share so the receiver can preview it. */
  entityTitle: string;
  /** Emoji stored with the share (project icon / task emoji). */
  entityEmoji?: string;
  /** Content snapshot (note markdown / task description) for the preview. */
  entityContent?: string;
}

const PERMISSIONS: { value: SharePermission; icon: React.ReactNode; labelKey: string; hintKey: string }[] = [
  { value: 'VIEW', icon: <EyeIcon className="size-3.5" />, labelKey: 'community.permission.view', hintKey: 'community.permission.viewHint' },
  { value: 'EDIT', icon: <ShieldIcon className="size-3.5" />, labelKey: 'community.permission.edit', hintKey: 'community.permission.editHint' },
];

/** Shares any entity (task, note, goal, project) with a friend. */
export const ShareEntityDialog: React.FC<ShareEntityDialogProps> = ({
  open,
  onOpenChange,
  entityType,
  entityId,
  entityTitle,
  entityEmoji,
  entityContent,
}) => {
  const t = useT();
  const friends = useCommunityStore((state) => state.friends);
  const shareEntity = useCommunityStore((state) => state.shareEntity);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [permission, setPermission] = useState<SharePermission>('VIEW');
  const [sending, setSending] = useState(false);

  const handleShare = async () => {
    if (!selectedUid) return;
    setSending(true);
    await shareEntity(entityType, entityId, selectedUid, permission, {
      title: entityTitle,
      emoji: entityEmoji,
      content: entityContent,
    });
    setSending(false);
    setSelectedUid(null);
    setPermission('VIEW');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text flex items-center gap-2">
            <Share2Icon className="size-5 text-magy-violet-primary" />
            {t('community.shares.dialogTitle')}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-magy-muted -mt-2 flex items-center gap-1.5 truncate">
          <span>{entityEmoji ?? '📄'}</span>
          <span className="truncate">{entityTitle}</span>
        </p>

        {friends.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <UsersIcon className="size-8 text-magy-violet-primary" />
            <p className="text-sm text-magy-muted">{t('community.shares.noFriends')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
            {friends.map((friend) => (
              <button
                key={friend.uid}
                type="button"
                onClick={() => setSelectedUid(friend.uid)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left cursor-pointer transition-colors ${
                  selectedUid === friend.uid
                    ? 'bg-magy-lime-primary/15 border border-magy-lime-primary/50'
                    : 'bg-magy-surface-2 border border-transparent hover:border-magy-border'
                }`}
              >
                <span className="text-lg shrink-0">{friend.avatarEmoji ?? '🙂'}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-magy-text truncate">
                    {friend.displayName || friend.username || t('community.noName')}
                  </p>
                  <p className="text-[11px] text-magy-muted truncate">{friend.email}</p>
                </div>
                {selectedUid === friend.uid && (
                  <span className="text-magy-lime-primary text-sm shrink-0">✓</span>
                )}
              </button>
            ))}
          </div>
        )}

        {friends.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] uppercase text-magy-muted font-bold">{t('community.permission.title')}</p>
            {PERMISSIONS.map((p) => (
              <label
                key={p.value}
                className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2 cursor-pointer"
              >
                <input
                  type="radio"
                  name="share-permission"
                  checked={permission === p.value}
                  onChange={() => setPermission(p.value)}
                  className="accent-[#C7EA46]"
                />
                <span className="text-sm text-magy-text flex items-center gap-1.5">
                  {p.icon} {t(p.labelKey)}
                </span>
                <span className="text-[11px] text-magy-muted ml-auto text-right">{t(p.hintKey)}</span>
              </label>
            ))}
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
            type="button"
            disabled={sending || !selectedUid}
            onClick={() => void handleShare()}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            {sending ? '…' : t('community.shares.shareButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
