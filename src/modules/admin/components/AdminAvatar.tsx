import { resolveAvatarColor, avatarInitial } from '@/utils/avatar';
import type { AdminAvatarProps } from '../types';

// #region Component

export const AdminAvatar: React.FC<AdminAvatarProps> = ({ row }) => {
  const color = resolveAvatarColor(row.avatarColor);
  const emoji = row.avatarEmoji;
  return (
    <span
      className="size-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2"
      style={{ backgroundColor: color + '26', borderColor: color + '59', color }}
    >
      {emoji ?? avatarInitial(row)}
    </span>
  );
};

// #endregion
