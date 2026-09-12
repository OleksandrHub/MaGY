import { resolveAvatarColor, avatarInitial } from '@/utils/avatar';
import type { AvatarSource } from '../types';

/** Avatar: colored circle with the first letter of the name/email. */
export const AdminAvatar: React.FC<{ row: AvatarSource }> = ({ row }) => {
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
