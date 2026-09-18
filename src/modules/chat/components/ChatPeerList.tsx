import { useMemo, useState } from 'react';
import { useChatStore, useChatUidRef } from '../store/useChatStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlusIcon, SearchIcon, ArrowLeftIcon } from 'lucide-react';
import { userDisplayName } from '@/utils/avatar';
import { matchesSearchFields } from '@/utils/search';
import { PeerRow } from './PeerRow';
import { PEER_SEARCH_MIN } from '../types';
import type { ChatPeerListProps } from '../types';

// #region Component

export const ChatPeerList: React.FC<ChatPeerListProps> = ({ onSelect }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const threads = useChatStore((state) => state.threads);
  const friends = useCommunityStore((state) => state.friends);
  const [composing, setComposing] = useState(false);
  const [search, setSearch] = useState('');

  const me = authUser?.uid ?? useChatUidRef.current;
  const friendByUid = useMemo(() => new Map(friends.map((f) => [f.uid, f])), [friends]);

  const nameOf = (uid: string) => {
    const friend = friendByUid.get(uid);
    return friend ? userDisplayName(friend) : uid.slice(0, 8);
  };

  const rows = useMemo(() => {
    const items = threads.map((thread) => {
      const uid = thread.participantUids.find((id) => id !== me) ?? thread.lastSenderUid;
      return {
        uid,
        friend: friendByUid.get(uid),
        snippet: thread.lastText ?? '',
        unread: thread.unread[me] ?? 0,
        lastAt: thread.lastAt ?? '',
      };
    });
    return items.sort((a, b) => {
      if (a.unread !== b.unread) return b.unread - a.unread;
      return b.lastAt.localeCompare(a.lastAt);
    });
  }, [threads, friendByUid, me]);

  const known = useMemo(() => new Set(rows.map((row) => row.uid)), [rows]);

  const candidates = useMemo(
    () =>
      friends.filter(
        (friend) =>
          !known.has(friend.uid) &&
          matchesSearchFields([friend.username, friend.displayName, friend.email], search)
      ),
    [friends, known, search]
  );

  const visibleRows = useMemo(
    () =>
      rows.filter((row) => {
        const friend = row.friend;
        return matchesSearchFields(
          [friend?.username, friend?.displayName, friend?.email, row.snippet],
          search
        );
      }),
    [rows, search]
  );

  const showSearch = composing || rows.length >= PEER_SEARCH_MIN;

  if (composing) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            size="icon-xs"
            variant="ghost"
            onClick={() => {
              setComposing(false);
              setSearch('');
            }}
            aria-label={t('chat.back')}
            className="text-magy-muted hover:text-magy-text shrink-0"
          >
            <ArrowLeftIcon className="size-4" />
          </Button>
          <span className="text-xs font-bold text-magy-teal-text flex-1 truncate">
            {t('chat.newChat')}
          </span>
        </div>
        <div className="relative">
          <SearchIcon className="size-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-magy-muted pointer-events-none" />
          <Input
            value={search}
            autoFocus
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('chat.searchFriends')}
            aria-label={t('chat.searchFriends')}
            className="bg-magy-surface-2 border-magy-border text-magy-text pl-7 text-xs h-8"
          />
        </div>
        {candidates.length === 0 ? (
          <p className="text-xs text-magy-muted py-3 text-center">{t('chat.noFriendsLeft')}</p>
        ) : (
          <div className="flex flex-col gap-1 max-h-72 overflow-y-auto pr-0.5">
            {candidates.map((friend) => (
              <PeerRow
                key={friend.uid}
                uid={friend.uid}
                name={userDisplayName(friend)}
                snippet={friend.email}
                unread={0}
                avatarEmoji={friend.avatarEmoji}
                avatarColor={friend.avatarColor}
                onlineAt={friend.onlineAt}
                onSelect={(uid) => {
                  setComposing(false);
                  setSearch('');
                  onSelect(uid);
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {showSearch && (
        <div className="relative">
          <SearchIcon className="size-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-magy-muted pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('chat.searchChats')}
            aria-label={t('chat.searchChats')}
            className="bg-magy-surface-2 border-magy-border text-magy-text pl-7 text-xs h-8"
          />
        </div>
      )}

      {rows.length === 0 ? (
        <p className="text-xs text-magy-muted py-3 text-center">{t('chat.empty')}</p>
      ) : visibleRows.length === 0 ? (
        <p className="text-xs text-magy-muted py-3 text-center">{t('chat.noMatches')}</p>
      ) : (
        <div className="flex flex-col gap-1 max-h-72 overflow-y-auto pr-0.5">
          {visibleRows.map((row) => (
            <PeerRow
              key={row.uid}
              uid={row.uid}
              name={nameOf(row.uid)}
              snippet={row.snippet}
              unread={row.unread}
              avatarEmoji={row.friend?.avatarEmoji}
              avatarColor={row.friend?.avatarColor}
              onlineAt={row.friend?.onlineAt}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}

      {friends.length > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setComposing(true)}
          className="h-8 text-xs border-magy-border text-magy-teal-text hover:bg-magy-surface-2 hover:text-magy-teal-text"
        >
          <PlusIcon className="size-3.5" />
          {t('chat.newChat')}
        </Button>
      )}
    </div>
  );
};

// #endregion
