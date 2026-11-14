import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { UsersIcon, StarIcon, LockIcon } from 'lucide-react';
import { avatarSwatch, userDisplayName, emailInitial, AVATAR_SIZE } from '@/utils/avatar';
import { PresenceDot } from '@/modules/chat/components/PresenceDot';
import { useCommunityStore } from '../store/useCommunityStore';
import { ROW_CLASS } from '../types';
import type { AvatarProps, FriendCountProps, StarButtonProps, UserRowProps } from '../types';

// #region Components

export const Avatar: React.FC<AvatarProps> = ({ user, size = AVATAR_SIZE.Default }) => (
  <span
    className={`${size} rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2`}
    style={avatarSwatch(user.avatarColor)}
  >
    {user.avatarEmoji ?? emailInitial(userDisplayName(user))}
  </span>
);

export const FriendCount: React.FC<FriendCountProps> = ({ count }) => {
  const t = useT();
  return (
    <span
      className="text-[0.6875rem] text-magy-muted flex items-center gap-0.5 shrink-0"
      title={t('community.friendsCountTitle')}
    >
      <UsersIcon className="size-3" />
      {count ?? 0}
    </span>
  );
};

export const StarButton: React.FC<StarButtonProps> = ({ user }) => {
  const t = useT();
  const profile = useCommunityStore((state) => state.profile);
  const toggleStar = useCommunityStore((state) => state.toggleStar);
  const starred = (profile?.stars ?? []).includes(user.uid);
  const label = starred ? t('community.star.remove') : t('community.star.add');
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      onClick={() => void toggleStar(user.uid)}
      aria-label={label}
      title={label}
      className={
        starred ? 'text-magy-warning-text!' : 'text-magy-muted hover:text-magy-warning-text!'
      }
    >
      <StarIcon className="size-4" fill={starred ? 'currentColor' : 'none'} />
    </Button>
  );
};

export const PrivateBadge: React.FC = () => {
  const t = useT();
  return (
    <span
      className="text-[0.6875rem] text-magy-muted flex items-center gap-0.5 shrink-0"
      title={t('community.privateHint')}
    >
      <LockIcon className="size-3" />
      {t('community.privateShort')}
    </span>
  );
};

export const UserRow: React.FC<UserRowProps> = ({ user, children }) => {
  const t = useT();
  return (
    <div className={ROW_CLASS}>
      <span className="relative shrink-0">
        <Avatar user={user} />
        <PresenceDot onlineAt={user.onlineAt} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-magy-text truncate flex items-center gap-1.5">
          {user.username || user.displayName || t('community.noName')}
          {user.private && <PrivateBadge />}
        </p>
        <p className="text-xs text-magy-muted truncate">{user.email}</p>
      </div>
      <FriendCount count={user.friendCount} />
      <StarButton user={user} />
      {children}
    </div>
  );
};

// #endregion
