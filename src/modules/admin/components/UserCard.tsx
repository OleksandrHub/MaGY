import { useAdminStore } from '../store/useAdminStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CrownIcon, BanIcon } from 'lucide-react';
import { AdminAvatar } from './AdminAvatar';
import type { UserCardProps } from '../types';


// #region Component

export const UserCard: React.FC<UserCardProps> = ({ user, isSelf }) => {
  const t = useT();
  const promote = useAdminStore((state) => state.promote);
  const demote = useAdminStore((state) => state.demote);
  const setBanned = useAdminStore((state) => state.setBanned);

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardContent className="flex flex-col gap-2.5 p-6">
        <div className="flex items-center gap-2.5">
          <AdminAvatar row={user} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-magy-text font-bold truncate flex items-center gap-1.5">
              {user.username || user.displayName || t('admin.noName')}
              {user.isAdmin && (
                <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold px-1.5 py-0 text-[0.6875rem]">
                  <CrownIcon className="size-3" />
                </Badge>
              )}
              {user.banned && (
                <Badge className="bg-magy-error! text-magy-dark-bg! font-bold px-1.5 py-0 text-[0.6875rem]">
                  <BanIcon className="size-3" />
                </Badge>
              )}
            </p>
            <p className="text-xs text-magy-muted truncate">
              {user.email}
              {user.friendCount ? ` · ${t('admin.friends', { count: user.friendCount })}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isSelf ? (
            <span className="text-xs text-magy-muted flex-1">{t('admin.you')}</span>
          ) : (
            <>
              {user.isAdmin ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text"
                  onClick={() => void demote(user.uid)}
                >
                  {t('admin.demote')}
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="h-7 px-2 text-xs bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
                  onClick={() => void promote(user.uid, user.email)}
                >
                  {t('admin.promote')}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className={
                  user.banned
                    ? 'h-7 px-2 ml-auto text-xs border-magy-border text-magy-muted'
                    : 'h-7 px-2 ml-auto text-xs border-magy-error text-magy-error-text'
                }
                onClick={() => void setBanned(user.uid, !user.banned)}
              >
                <BanIcon className="size-3" />
                {user.banned ? t('admin.unban') : t('admin.ban')}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
