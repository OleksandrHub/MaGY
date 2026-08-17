import React, { useState } from 'react';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Share2Icon, UsersIcon } from 'lucide-react';

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Firestore id of the entity being shared (project or task). */
  entityId: string;
  entityName: string;
}

export const ShareDialog: React.FC<ShareDialogProps> = ({ open, onOpenChange, entityId, entityName }) => {
  const t = useT();
  const friends = useCommunityStore((state) => state.friends);
  const shareEntity = useCommunityStore((state) => state.shareEntity);
  const [permission, setPermission] = useState<'VIEW' | 'EDIT'>('VIEW');
  const [sharedTo, setSharedTo] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text flex items-center gap-2">
            <Share2Icon className="size-5 text-magy-violet-primary" />
            {t('community.shareDialog.title')}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-magy-muted -mt-2">{entityName}</p>

        {friends.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <UsersIcon className="size-8 text-magy-violet-primary" />
            <p className="text-sm text-magy-muted">{t('community.shareDialog.noFriends')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {friends.map((friend) => (
              <div
                key={friend.uid}
                className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-magy-text truncate">
                    {friend.username || friend.displayName || t('community.noName')}
                  </p>
                  <p className="text-[11px] text-magy-muted truncate">{friend.email}</p>
                </div>
                <select
                  value={sharedTo === friend.uid ? permission : 'VIEW'}
                  onChange={(e) => setPermission(e.target.value as 'VIEW' | 'EDIT')}
                  className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
                  aria-label={t('community.permission.label')}
                >
                  <option value="VIEW">{t('community.permission.view')}</option>
                  <option value="EDIT">{t('community.permission.edit')}</option>
                </select>
                <Button
                  size="sm"
                  disabled={sharedTo === friend.uid}
                  onClick={() => {
                    setSharedTo(friend.uid);
                    void shareEntity('PROJECT', entityId, friend.uid, permission);
                  }}
                  className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
                >
                  {sharedTo === friend.uid ? '✓' : t('community.shareDialog.share')}
                </Button>
              </div>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
