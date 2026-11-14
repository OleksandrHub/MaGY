import { Badge } from '@/components/ui/badge';
import { avatarSwatch, AVATAR_SIZE } from '@/utils/avatar';
import { PresenceDot } from './PresenceDot';
import { PresenceDotSize } from '../types';
import type { PeerRowProps } from '../types';

// #region Component

export const PeerRow: React.FC<PeerRowProps> = ({
  uid,
  name,
  snippet,
  unread,
  avatarEmoji,
  avatarColor,
  onlineAt,
  selected,
  onSelect,
}) => (
  <button
    type="button"
    onClick={() => onSelect(uid)}
    className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left w-full cursor-pointer transition-colors ${
      selected
        ? 'bg-magy-teal-primary/20 border border-magy-teal-primary/50'
        : 'bg-magy-surface-2 border border-transparent hover:border-magy-border'
    }`}
  >
    <span className="relative shrink-0">
      <span
        className={`${AVATAR_SIZE.Small} rounded-full flex items-center justify-center text-xs font-bold border-2`}
        style={avatarSwatch(avatarColor)}
      >
        {avatarEmoji ?? name.charAt(0).toUpperCase()}
      </span>
      <PresenceDot onlineAt={onlineAt} size={PresenceDotSize.Small} />
    </span>
    <span className="min-w-0 flex-1">
      <span className={`block text-xs truncate ${unread > 0 ? 'font-bold text-magy-text' : 'text-magy-text'}`}>
        {name}
      </span>
      {snippet && (
        <span
          className={`block text-[0.6875rem] truncate ${
            unread > 0 ? 'text-magy-teal-text' : 'text-magy-muted'
          }`}
        >
          {snippet}
        </span>
      )}
    </span>
    {unread > 0 && (
      <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold px-1.5 shrink-0">
        {unread}
      </Badge>
    )}
  </button>
);

// #endregion
