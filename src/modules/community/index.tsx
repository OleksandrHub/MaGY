import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCommunityStore, useAuthUidRef } from './store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useT } from '@/i18n/useI18nStore';
import { ShareEntityType, SharePermission } from '@/types';
import type { Share } from '@/types';
import { Masonry } from '@/components/Masonry';
import { Pagination } from '@/components/ui/pagination';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  UsersIcon,
  UserPlusIcon,
  SearchIcon,
  Share2Icon,
  CheckIcon,
  XIcon,
  InboxIcon,
  CloudOffIcon,
  MessageCircleIcon,
} from 'lucide-react';
import { useChatStore } from '@/modules/chat/store/useChatStore';
import { matchesSearchFields } from '@/utils/search';
import { paginate } from '@/utils/paginate';
import { userDisplayName } from '@/utils/avatar';
import { BUSY_LABEL } from '@/utils/ui';
import { ProfileCard } from './components/ProfileCard';
import { UserRow } from './components/UserBits';
import {
  CARD_CLASS,
  ENTITY_EMOJI,
  FRIEND_PAGE_SIZE,
  FRIEND_SEARCH_MIN,
  INPUT_CLASS,
  PAGE_SIZES,
  ROW_CLASS,
  SHARE_PAGE_SIZE,
} from './types';
import type { CommunityModuleProps, CommunityUser, ShareWithUser } from './types';

// #region Component

export const CommunityModule: React.FC<CommunityModuleProps> = ({ onNavigate }) => {
  const t = useT();
  const available = useCommunityStore((state) => state.available);
  const ready = useCommunityStore((state) => state.ready);
  const profile = useCommunityStore((state) => state.profile);
  const friends = useCommunityStore((state) => state.friends);
  const incoming = useCommunityStore((state) => state.incoming);
  const outgoing = useCommunityStore((state) => state.outgoing);
  const receivedShares = useCommunityStore((state) => state.receivedShares);
  const sentShares = useCommunityStore((state) => state.sentShares);
  const searchResults = useCommunityStore((state) => state.searchResults);
  const searching = useCommunityStore((state) => state.searching);
  const searchUsers = useCommunityStore((state) => state.searchUsers);
  const sendRequest = useCommunityStore((state) => state.sendRequest);
  const respondRequest = useCommunityStore((state) => state.respondRequest);
  const unshare = useCommunityStore((state) => state.unshare);

  const authUser = useAuthStore((state) => state.user);
  const projects = useProjectStore((state) => state.projects);
  const addTask = useTaskStore((state) => state.addTask);
  const addNote = useNoteStore((state) => state.addNote);
  const addGoal = useGoalStore((state) => state.addGoal);
  const chatThreads = useChatStore((state) => state.threads);
  const openDock = useChatStore((state) => state.openDock);

  const [search, setSearch] = useState('');
  const [searchedFor, setSearchedFor] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [friendQuery, setFriendQuery] = useState('');
  const [friendPage, setFriendPage] = useState(1);
  const [friendPageSize, setFriendPageSize] = useState(FRIEND_PAGE_SIZE);
  const [recvPage, setRecvPage] = useState(1);
  const [recvPageSize, setRecvPageSize] = useState(SHARE_PAGE_SIZE);
  const [sentPage, setSentPage] = useState(1);
  const [sentPageSize, setSentPageSize] = useState(SHARE_PAGE_SIZE);

  const unreadByUid = useMemo(() => {
    const me = authUser?.uid ?? '';
    const map = new Map<string, number>();
    for (const thread of chatThreads) {
      const peer = thread.participantUids.find((uid) => uid !== me);
      const unread = thread.unread[me] ?? 0;
      if (peer && unread > 0) map.set(peer, unread);
    }
    return map;
  }, [chatThreads, authUser?.uid]);

  const filteredFriends = useMemo(
    () =>
      friends.filter((friend) =>
        matchesSearchFields([friend.username, friend.displayName, friend.email], friendQuery)
      ),
    [friends, friendQuery]
  );

  const friendView = paginate(filteredFriends, friendPage, friendPageSize);
  const recvView = paginate(receivedShares, recvPage, recvPageSize);
  const sentView = paginate(sentShares, sentPage, sentPageSize);

  useEffect(() => {
    useAuthUidRef.current = authUser?.uid ?? '';
  }, [authUser?.uid]);

  const importShare = (share: Share) => {
    const title =
      share.entityTitle || t('community.shares.task', { id: share.entityId.slice(0, 8) });
    if (share.entityType === ShareEntityType.Task) {
      addTask(title, 'ONE_TIME', 'MEDIUM', [], undefined, undefined, undefined, undefined, undefined);
      toast.success(t('toast.taskImported'));
      return;
    }
    if (share.entityType === ShareEntityType.Note) {
      addNote({ title, contentMd: share.entityContent ?? '' });
      toast.success(t('toast.noteImported'));
      return;
    }
    if (share.entityType === ShareEntityType.Goal) {
      addGoal({ title, period: 'MONTH' });
      toast.success(t('toast.goalImported'));
    }
  };

  const entityEmoji = (share: Share) =>
    share.entityType === ShareEntityType.Goal
      ? share.entityEmoji ?? ENTITY_EMOJI[ShareEntityType.Goal]
      : ENTITY_EMOJI[share.entityType];

  const entityTitle = (share: Share) =>
    share.entityTitle ||
    (share.entityType === ShareEntityType.Project
      ? projects.find((p) => p.id === share.entityId)?.name ?? share.entityId.slice(0, 8)
      : t('community.shares.task', { id: share.entityId.slice(0, 8) }));

  const permissionLabel = (share: Share) =>
    t(
      share.permission === SharePermission.Edit
        ? 'community.permission.edit'
        : 'community.permission.view'
    );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearchedFor(search);
    setSentTo(null);
    void searchUsers(search);
  };

  const handleSend = (user: CommunityUser) => {
    setSentTo(user.uid);
    void sendRequest(user.uid);
  };

  const renderShareRow = (share: ShareWithUser, sent: boolean) => (
    <div key={share.id} className={ROW_CLASS}>
      <span className="text-lg shrink-0">{entityEmoji(share)}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-magy-text truncate">{entityTitle(share)}</p>
        <p className="text-xs text-magy-muted truncate">
          {sent ? '→' : t('community.shares.from')} {userDisplayName(share.user)} ·{' '}
          {permissionLabel(share)}
        </p>
      </div>
      {sent ? (
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => void unshare(share.id)}
          aria-label={t('community.shares.unshare')}
          className="text-magy-muted hover:text-magy-error-text shrink-0"
        >
          <XIcon className="size-4" />
        </Button>
      ) : share.entityType === ShareEntityType.Project && onNavigate ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onNavigate('projects')}
          className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text shrink-0"
        >
          {t('community.shares.open')}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => importShare(share)}
          className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-lime-text shrink-0"
        >
          {t('community.shares.import')}
        </Button>
      )}
    </div>
  );

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('community.title')}</h2>
        <p className="text-xs text-magy-muted mt-1">{t('community.subtitle')}</p>
      </div>

      {ready && !available && (
        <div className="mb-6 rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-4 flex items-start gap-3">
          <CloudOffIcon className="size-5 text-magy-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-magy-warning-text">
              {t('community.unavailable')}
            </p>
            <p className="text-xs text-magy-warning-text/80 mt-1">
              {t('community.unavailableHint')}
            </p>
          </div>
        </div>
      )}

      {!ready ? (
        <p className="text-magy-muted">{t('community.loading')}</p>
      ) : (
        <Masonry>
          <ProfileCard profile={profile} />

          <Card className={CARD_CLASS}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
                <SearchIcon className="size-4 text-magy-violet-primary" />
                {t('community.search.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('community.search.placeholder')}
                  className={INPUT_CLASS}
                />
                <Button
                  type="submit"
                  disabled={searching}
                  className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold shrink-0"
                >
                  {searching ? BUSY_LABEL : t('community.search.button')}
                </Button>
              </form>

              {searchResults.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-magy-muted">{t('community.search.found')}</p>
                  {searchResults.map((user) => (
                    <UserRow key={user.uid} user={user}>
                      <Button
                        size="sm"
                        disabled={sentTo === user.uid}
                        onClick={() => handleSend(user)}
                        className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
                      >
                        {sentTo === user.uid ? '✓' : <UserPlusIcon className="size-4" />}
                        {sentTo === user.uid ? t('community.sent') : t('community.addFriend')}
                      </Button>
                    </UserRow>
                  ))}
                </div>
              )}
              {searchedFor && searchResults.length === 0 && !searching && (
                <p className="text-xs text-magy-muted">{t('community.search.notFound')}</p>
              )}
            </CardContent>
          </Card>

          <Card className={CARD_CLASS}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
                <InboxIcon className="size-4 text-magy-teal-primary" />
                {t('community.requests.title')}
                {incoming.length > 0 && (
                  <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">
                    {incoming.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {incoming.length === 0 ? (
                <p className="text-sm text-magy-muted">{t('community.requests.empty')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {incoming.map((request) => (
                    <UserRow key={request.id} user={request.user}>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          size="icon-sm"
                          onClick={() => void respondRequest(request.id, true)}
                          aria-label={t('community.requests.accept')}
                          className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary!"
                        >
                          <CheckIcon className="size-4" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => void respondRequest(request.id, false)}
                          aria-label={t('community.requests.decline')}
                          className="text-magy-muted hover:text-magy-error-text"
                        >
                          <XIcon className="size-4" />
                        </Button>
                      </div>
                    </UserRow>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className={CARD_CLASS}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
                <UsersIcon className="size-4 text-magy-lime-primary" />
                {t('community.friends.title')}
                {friends.length > 0 && (
                  <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                    {friends.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <p className="text-sm text-magy-muted">{t('community.friends.empty')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {friends.length > FRIEND_SEARCH_MIN && (
                    <div className="relative">
                      <SearchIcon className="size-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-magy-muted pointer-events-none" />
                      <Input
                        value={friendQuery}
                        onChange={(e) => {
                          setFriendQuery(e.target.value);
                          setFriendPage(1);
                        }}
                        placeholder={t('community.friends.search')}
                        aria-label={t('community.friends.search')}
                        className={`${INPUT_CLASS} pl-8 text-xs h-8`}
                      />
                    </div>
                  )}
                  {friendView.items.map((friend) => (
                    <UserRow key={friend.uid} user={friend}>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => openDock(friend.uid)}
                        aria-label={t('chat.open')}
                        title={t('chat.open')}
                        className="text-magy-muted hover:text-magy-teal-text relative shrink-0"
                      >
                        <MessageCircleIcon className="size-4" />
                        {(unreadByUid.get(friend.uid) ?? 0) > 0 && (
                          <Badge className="absolute -top-1 -right-1 bg-magy-teal-primary! text-magy-dark-bg! font-bold px-1 text-[0.6875rem] leading-none">
                            {unreadByUid.get(friend.uid)}
                          </Badge>
                        )}
                      </Button>
                    </UserRow>
                  ))}
                  {filteredFriends.length === 0 && (
                    <p className="text-xs text-magy-muted">{t('community.friends.notFound')}</p>
                  )}
                  {filteredFriends.length > friendPageSize && (
                    <Pagination
                      total={filteredFriends.length}
                      page={friendView.page}
                      pageSize={friendPageSize}
                      onPageChange={setFriendPage}
                      onPageSizeChange={(size) => {
                        setFriendPageSize(size);
                        setFriendPage(1);
                      }}
                      pageSizes={PAGE_SIZES}
                    />
                  )}
                </div>
              )}
              {outgoing.length > 0 && (
                <>
                  <p className="text-xs text-magy-muted mt-4 mb-1">
                    {t('community.outgoing.title')}
                  </p>
                  <div className="flex flex-col gap-2">
                    {outgoing.map((request) => (
                      <UserRow key={request.id} user={request.user}>
                        <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                          {t('community.outgoing.pending')}
                        </Badge>
                      </UserRow>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className={CARD_CLASS}>
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
                <Share2Icon className="size-4 text-magy-violet-primary" />
                {t('community.shares.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div>
                <p className="text-xs text-magy-muted mb-1.5">{t('community.shares.toMe')}</p>
                {receivedShares.length === 0 ? (
                  <p className="text-sm text-magy-muted">{t('community.shares.empty')}</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {recvView.items.map((share) => renderShareRow(share, false))}
                    {receivedShares.length > recvPageSize && (
                      <Pagination
                        total={receivedShares.length}
                        page={recvView.page}
                        pageSize={recvPageSize}
                        onPageChange={setRecvPage}
                        onPageSizeChange={(size) => {
                          setRecvPageSize(size);
                          setRecvPage(1);
                        }}
                        pageSizes={PAGE_SIZES}
                      />
                    )}
                  </div>
                )}
              </div>

              {sentShares.length > 0 && (
                <div>
                  <p className="text-xs text-magy-muted mb-1.5">{t('community.shares.byMe')}</p>
                  <div className="flex flex-col gap-1.5">
                    {sentView.items.map((share) => renderShareRow(share, true))}
                    {sentShares.length > sentPageSize && (
                      <Pagination
                        total={sentShares.length}
                        page={sentView.page}
                        pageSize={sentPageSize}
                        onPageChange={setSentPage}
                        onPageSizeChange={(size) => {
                          setSentPageSize(size);
                          setSentPage(1);
                        }}
                        pageSizes={PAGE_SIZES}
                      />
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Masonry>
      )}
    </div>
  );
};

// #endregion
