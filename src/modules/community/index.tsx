import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCommunityStore, type CommunityUser } from './store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useT } from '@/i18n/useI18nStore';
import type { Share } from '@/types';
import { Masonry } from '@/components/Masonry';
import { Pagination } from '@/components/ui/pagination';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  UsersIcon,
  UserPlusIcon,
  SearchIcon,
  Share2Icon,
  CheckIcon,
  XIcon,
  InboxIcon,
  CloudOffIcon,
  StarIcon,
  LockIcon,
  ShieldCheckIcon,
  SaveIcon,
  MailIcon,
  PlusIcon,
  MessageCircleIcon,
} from 'lucide-react';
import { useAuthUidRef } from './store/useCommunityStore';
import { useChatStore } from '@/modules/chat/store/useChatStore';
import { PresenceDot } from '@/modules/chat/components/PresenceDot';
import { AVATAR_COLOR_MAP } from '@/utils/avatar';

interface CommunityModuleProps {
  onNavigate?: (view: string) => void;
}

/** Avatar emoji options for the profile editor. */
const AVATAR_EMOJIS = ['🙂', '😎', '🦊', '🐱', '🐶', '🚀', '🌙', '🔥', '💎', '🎧', '🍀', '🌟'];

/** Avatar accent colors (brand palette keys mapped to hex). */
const AVATAR_COLORS = AVATAR_COLOR_MAP;

/** Avatar: emoji (or initial fallback) on a colored circle. */
const Avatar: React.FC<{ user: CommunityUser; size?: string }> = ({ user, size = 'size-9' }) => {
  const color = AVATAR_COLORS[user.avatarColor ?? 'violet'] ?? AVATAR_COLORS.violet;
  const emoji = user.avatarEmoji;
  const initial = (user.username || user.displayName || user.email).charAt(0).toUpperCase();
  return (
    <span
      className={`${size} rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2`}
      style={{ backgroundColor: color + '26', borderColor: color + '59', color }}
    >
      {emoji ?? initial}
    </span>
  );
};

/** Avatar with the online presence dot. */
const AvatarWithPresence: React.FC<{ user: CommunityUser; size?: string }> = ({ user, size }) => (
  <span className="relative shrink-0">
    <Avatar user={user} size={size} />
    <PresenceDot onlineAt={user.onlineAt} />
  </span>
);
/** Friend count badge — just for looks, next to each person. */
const FriendCount: React.FC<{ count?: number }> = ({ count }) => {
  const t = useT();
  return (
    <span className="text-[10px] text-magy-muted flex items-center gap-0.5 shrink-0" title={t('community.friendsCountTitle')}>
      <UsersIcon className="size-3" />
      {count ?? 0}
    </span>
  );
};

/** Star toggle: adds/removes a user from my stars (allowed to request me when private). */
const StarButton: React.FC<{ user: CommunityUser }> = ({ user }) => {
  const t = useT();
  const profile = useCommunityStore((state) => state.profile);
  const toggleStar = useCommunityStore((state) => state.toggleStar);
  const starred = (profile?.stars ?? []).includes(user.uid);
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      onClick={() => void toggleStar(user.uid)}
      aria-label={starred ? t('community.star.remove') : t('community.star.add')}
      title={starred ? t('community.star.remove') : t('community.star.add')}
      className={starred ? 'text-magy-warning-text!' : 'text-magy-muted hover:text-magy-warning-text!'}
    >
      <StarIcon className="size-4" fill={starred ? 'currentColor' : 'none'} />
    </Button>
  );
};

/** Private account badge. */
const PrivateBadge: React.FC = () => {
  const t = useT();
  return (
    <span
      className="text-[10px] text-magy-muted flex items-center gap-0.5 shrink-0"
      title={t('community.privateHint')}
    >
      <LockIcon className="size-3" />
      {t('community.privateShort')}
    </span>
  );
};

interface ProfileCardProps {
  profile: CommunityUser | null;
  onNavigate?: (view: string) => void;
}

/** My profile editor: username, emails, avatar, private mode. */
const ProfileCard: React.FC<ProfileCardProps> = ({ profile }) => {
  const t = useT();
  const updateProfile = useCommunityStore((state) => state.updateProfile);
  const addEmail = useCommunityStore((state) => state.addEmail);
  const removeEmail = useCommunityStore((state) => state.removeEmail);

  const [username, setUsername] = useState('');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [emailError, setEmailError] = useState('');

  /** Sync the editor whenever the live profile changes. */
  useEffect(() => {
    if (profile) {
      setUsername(profile.username ?? '');
      setNameError('');
    }
  }, [profile?.username, profile?.emails?.length]);

  const saveName = async () => {
    if (!profile) return;
    setSaving(true);
    setNameError('');
    const res = await updateProfile({ username });
    if (!res.ok && res.error) setNameError(t(res.error));
    setSaving(false);
  };

  const handleAddEmail = async () => {
    if (!emailDraft.trim()) return;
    setEmailError('');
    const ok = await addEmail(emailDraft);
    if (!ok) setEmailError(t('community.emailInvalid'));
    else setEmailDraft('');
  };

  const togglePrivate = (v: boolean) => {
    void updateProfile({ private: v });
  };

  const setAvatar = (field: 'avatarEmoji' | 'avatarColor', value: string) => {
    void updateProfile({ [field]: value } as Partial<{ avatarEmoji: string; avatarColor: string }>);
  };

  if (!profile) {
    return (
      <Card className="bg-magy-surface border-magy-border text-magy-text">
        <CardHeader>
          <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
            <ShieldCheckIcon className="size-4 text-magy-lime-primary" />
            {t('community.profile.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-magy-muted">{t('community.loading')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
          <ShieldCheckIcon className="size-4 text-magy-lime-primary" />
          {t('community.profile.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Avatar picker */}
        <div className="flex items-center gap-3">
          <Avatar user={profile} size="size-12" />
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-1">
              {AVATAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatar('avatarEmoji', emoji)}
                  className={`size-7 rounded-md text-base flex items-center justify-center transition-colors ${
                    profile.avatarEmoji === emoji
                      ? 'bg-magy-lime-primary/25 ring-1 ring-magy-lime-primary'
                      : 'bg-magy-surface-2 hover:bg-magy-surface-2/70'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {Object.entries(AVATAR_COLORS).map(([key, hex]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAvatar('avatarColor', key)}
                  className={`size-5 rounded-full transition-transform ${profile.avatarColor === key ? 'ring-2 ring-offset-1 ring-offset-magy-surface scale-110' : 'hover:scale-110'}`}
                  style={{ backgroundColor: hex, ['--tw-ring-color' as string]: hex }}
                  aria-label={key}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Unique username */}
        <div>
          <label className="text-xs text-magy-muted mb-1 block">{t('community.usernameLabel')}</label>
          <div className="flex gap-2">
            <Input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setNameError('');
              }}
              placeholder={t('community.usernamePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
            <Button
              onClick={() => void saveName()}
              disabled={saving || !username.trim() || username === profile.username}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              <SaveIcon className="size-4" />
              {t('community.save')}
            </Button>
          </div>
          {nameError && <p className="text-xs text-magy-error-text mt-1">{nameError}</p>}
          <p className="text-[11px] text-magy-muted mt-1">{t('community.usernameHint')}</p>
        </div>

        {/* Emails bound to this name */}
        <div>
          <label className="text-xs text-magy-muted mb-1 block">{t('community.emailsLabel')}</label>
          <div className="flex flex-col gap-1.5">
            {(profile.emails ?? []).map((email) => (
              <div key={email} className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-2.5 py-1.5">
                <MailIcon className="size-3.5 text-magy-muted shrink-0" />
                <span className="text-sm text-magy-text flex-1 truncate">{email}</span>
                {(profile.emails?.length ?? 0) > 1 && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => void removeEmail(email)}
                    aria-label={t('community.emailRemove')}
                    className="text-magy-muted hover:text-magy-error-text! shrink-0"
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-1.5">
            <Input
              type="email"
              value={emailDraft}
              onChange={(e) => {
                setEmailDraft(e.target.value);
                setEmailError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddEmail();
                }
              }}
              placeholder={t('community.emailPlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
            <Button
              onClick={() => void handleAddEmail()}
              disabled={!emailDraft.trim()}
              variant="outline"
              className="border-magy-border text-magy-text hover:bg-magy-surface-2 shrink-0"
            >
              <PlusIcon className="size-4" />
            </Button>
          </div>
          {emailError && <p className="text-xs text-magy-error-text mt-1">{emailError}</p>}
        </div>

        {/* Private mode */}
        <div className="flex items-center justify-between rounded-lg bg-magy-surface-2 px-3 py-2.5">
          <div>
            <p className="text-sm text-magy-text font-bold flex items-center gap-1.5">
              <LockIcon className="size-3.5 text-magy-warning-text" />
              {t('community.privateLabel')}
            </p>
            <p className="text-[11px] text-magy-muted mt-0.5">{t('community.privateHint')}</p>
          </div>
          <Switch checked={!!profile.private} onCheckedChange={togglePrivate} />
        </div>
      </CardContent>
    </Card>
  );
};

export const CommunityModule: React.FC<CommunityModuleProps> = ({ onNavigate }) => {
  const t = useT();
  const {
    available,
    ready,
    profile,
    friends,
    incoming,
    outgoing,
    receivedShares,
    sentShares,
    searchResults,
    searching,
    searchUsers,
    sendRequest,
    respondRequest,
    unshare,
  } = useCommunityStore();
  const authUser = useAuthStore((state) => state.user);
  const projects = useProjectStore((state) => state.projects);
  const addTask = useTaskStore((state) => state.addTask);
  const addNote = useNoteStore((state) => state.addNote);
  const addGoal = useGoalStore((state) => state.addGoal);
  const [search, setSearch] = useState('');
  const [searchingEmail, setSearchingEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  /** Local friends filter (by name — the server search only matches email/username). */
  const [friendQuery, setFriendQuery] = useState('');
  const [friendPage, setFriendPage] = useState(1);
  const [friendPageSize, setFriendPageSize] = useState(10);
  const [recvPage, setRecvPage] = useState(1);
  const [recvPageSize, setRecvPageSize] = useState(5);
  const [sentPage, setSentPage] = useState(1);
  const [sentPageSize, setSentPageSize] = useState(5);
  const chatThreads = useChatStore((state) => state.threads);
  const openDock = useChatStore((state) => state.openDock);

  /** Unread DM count per friend uid (drives the badge on the message button). */
  const unreadByUid = React.useMemo(() => {
    const me = authUser?.uid ?? '';
    const map = new Map<string, number>();
    for (const th of chatThreads) {
      const peer = th.participantUids.find((uid) => uid !== me);
      const unread = th.unread[me] ?? 0;
      if (peer && unread > 0) map.set(peer, unread);
    }
    return map;
  }, [chatThreads, authUser?.uid]);

  /** Opens the floating chat dock on a thread with a friend. */
  const openChat = (uid: string) => {
    openDock(uid);
  };

  /** Friends narrowed by the local name search (case-insensitive substring). */
  const filteredFriends = React.useMemo(() => {
    const q = friendQuery.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) =>
      [f.username, f.displayName, f.email].some((field) =>
        (field ?? '').toLowerCase().includes(q)
      )
    );
  }, [friends, friendQuery]);

  const friendPageCount = Math.max(1, Math.ceil(filteredFriends.length / friendPageSize));
  const safeFriendPage = Math.min(Math.max(1, friendPage), friendPageCount);
  const friendItems = filteredFriends.slice(
    (safeFriendPage - 1) * friendPageSize,
    safeFriendPage * friendPageSize
  );

  const recvPageCount = Math.max(1, Math.ceil(receivedShares.length / recvPageSize));
  const safeRecvPage = Math.min(Math.max(1, recvPage), recvPageCount);
  const recvItems = receivedShares.slice(
    (safeRecvPage - 1) * recvPageSize,
    safeRecvPage * recvPageSize
  );

  const sentPageCount = Math.max(1, Math.ceil(sentShares.length / sentPageSize));
  const safeSentPage = Math.min(Math.max(1, sentPage), sentPageCount);
  const sentItems = sentShares.slice(
    (safeSentPage - 1) * sentPageSize,
    safeSentPage * sentPageSize
  );

  /** Copies a received share into the local database as my own entity. */
  const importShare = (share: Share) => {
    const title = share.entityTitle || t('community.shares.task', { id: share.entityId.slice(0, 8) });
    if (share.entityType === 'TASK') {
      addTask(title, 'ONE_TIME', 'MEDIUM', [], undefined, undefined, undefined, undefined, undefined);
      toast.success(t('toast.taskImported'));
    } else if (share.entityType === 'NOTE') {
      addNote({ title, contentMd: share.entityContent ?? '' });
      toast.success(t('toast.noteImported'));
    } else if (share.entityType === 'GOAL') {
      addGoal({ title, period: 'MONTH' });
      toast.success(t('toast.goalImported'));
    }
  };

  /** Keep the current uid for Firestore writes without importing the auth store. */
  useEffect(() => {
    useAuthUidRef.current = authUser?.uid ?? '';
  }, [authUser?.uid]);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? id.slice(0, 8);

  /** Emoji shown next to a share, by entity type. */
  const entityEmoji = (type: Share['entityType'], fallback?: string) =>
    type === 'PROJECT'
      ? '📁'
      : type === 'TASK'
        ? '✅'
        : type === 'NOTE'
          ? '📝'
          : fallback ?? '🎯';

  /** Title shown for a share (denormalized snapshot, falls back to ids). */
  const entityTitle = (share: Share) =>
    share.entityTitle ||
    (share.entityType === 'PROJECT'
      ? projectName(share.entityId)
      : t('community.shares.task', { id: share.entityId.slice(0, 8) }));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearchingEmail(search);
    setSentTo(null);
    void searchUsers(search);
  };

  const handleSend = (user: CommunityUser) => {
    setSentTo(user.uid);
    void sendRequest(user.uid);
  };

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('community.title')}</h2>
        <p className="text-xs text-magy-muted mt-1">{t('community.subtitle')}</p>
      </div>

      {/* Firestore unavailable */}
      {ready && !available && (
        <div className="mb-6 rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-4 flex items-start gap-3">
          <CloudOffIcon className="size-5 text-magy-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-magy-warning-text">{t('community.unavailable')}</p>
            <p className="text-xs text-magy-warning-text/80 mt-1">{t('community.unavailableHint')}</p>
          </div>
        </div>
      )}

      {!ready ? (
        <p className="text-magy-muted">{t('community.loading')}</p>
      ) : (
        <Masonry>
          {/* My profile */}
          <ProfileCard profile={profile} />

          {/* Search friends */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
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
                  className="bg-magy-surface-2 border-magy-border text-magy-text"
                />
                <Button
                  type="submit"
                  disabled={searching}
                  className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold shrink-0"
                >
                  {searching ? '…' : t('community.search.button')}
                </Button>
              </form>

              {searchResults.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-magy-muted">{t('community.search.found')}</p>
                  {searchResults.map((user) => (
                    <div
                      key={user.uid}
                      className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                    >
                      <AvatarWithPresence user={user} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate flex items-center gap-1.5">
                          {user.username || user.displayName || t('community.noName')}
                          {user.private && <PrivateBadge />}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{user.email}</p>
                      </div>
                      <FriendCount count={user.friendCount} />
                      <StarButton user={user} />
                      <Button
                        size="sm"
                        disabled={sentTo === user.uid}
                        onClick={() => handleSend(user)}
                        className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
                      >
                        {sentTo === user.uid ? '✓' : <UserPlusIcon className="size-4" />}
                        {sentTo === user.uid ? t('community.sent') : t('community.addFriend')}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              {searchingEmail && searchResults.length === 0 && !searching && (
                <p className="text-xs text-magy-muted">{t('community.search.notFound')}</p>
              )}
            </CardContent>
          </Card>

          {/* Incoming requests */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
                <InboxIcon className="size-4 text-magy-teal-primary" />
                {t('community.requests.title')}
                {incoming.length > 0 && (
                  <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">{incoming.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {incoming.length === 0 ? (
                <p className="text-sm text-magy-muted">{t('community.requests.empty')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {incoming.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                    >
                      <AvatarWithPresence user={request.user} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate flex items-center gap-1.5">
                          {request.user.username || request.user.displayName || t('community.noName')}
                          {request.user.private && <PrivateBadge />}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{request.user.email}</p>
                      </div>
                      <FriendCount count={request.user.friendCount} />
                      <StarButton user={request.user} />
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
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Friends */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
                <UsersIcon className="size-4 text-magy-lime-primary" />
                {t('community.friends.title')}
                {friends.length > 0 && (
                  <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">{friends.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <p className="text-sm text-magy-muted">{t('community.friends.empty')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {friends.length > 5 && (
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
                        className="bg-magy-surface-2 border-magy-border text-magy-text pl-8 text-xs h-8"
                      />
                    </div>
                  )}
                  {friendItems.map((friend) => (
                    <div
                      key={friend.uid}
                      className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                    >
                      <AvatarWithPresence user={friend} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate flex items-center gap-1.5">
                          {friend.username || friend.displayName || t('community.noName')}
                          {friend.private && <PrivateBadge />}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{friend.email}</p>
                      </div>
                      <FriendCount count={friend.friendCount} />
                      <StarButton user={friend} />
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => openChat(friend.uid)}
                        aria-label={t('chat.open')}
                        title={t('chat.open')}
                        className="text-magy-muted hover:text-magy-teal-text relative shrink-0"
                      >
                        <MessageCircleIcon className="size-4" />
                        {(unreadByUid.get(friend.uid) ?? 0) > 0 && (
                          <Badge className="absolute -top-1 -right-1 bg-magy-teal-primary! text-magy-dark-bg! font-bold px-1 text-[10px] leading-none">
                            {unreadByUid.get(friend.uid)}
                          </Badge>
                        )}
                      </Button>
                    </div>
                  ))}
                  {filteredFriends.length === 0 && (
                    <p className="text-xs text-magy-muted">{t('community.friends.notFound')}</p>
                  )}
                  {filteredFriends.length > friendPageSize && (
                    <Pagination
                      total={filteredFriends.length}
                      page={safeFriendPage}
                      pageSize={friendPageSize}
                      onPageChange={setFriendPage}
                      onPageSizeChange={(size) => {
                        setFriendPageSize(size);
                        setFriendPage(1);
                      }}
                      pageSizes={[5, 10, 15]}
                    />
                  )}
                </div>
              )}
              {outgoing.length > 0 && (
                <>
                  <p className="text-xs text-magy-muted mt-4 mb-1">{t('community.outgoing.title')}</p>
                  <div className="flex flex-col gap-2">
                    {outgoing.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center gap-2 rounded-lg bg-magy-surface-2/60 px-3 py-2"
                      >
                        <AvatarWithPresence user={request.user} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate flex items-center gap-1.5">
                            {request.user.username || request.user.displayName || t('community.noName')}
                            {request.user.private && <PrivateBadge />}
                          </p>
                          <p className="text-[11px] text-magy-muted truncate">{request.user.email}</p>
                        </div>
                        <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                          {t('community.outgoing.pending')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Shares */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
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
                    {recvItems.map((share) => (
                      <div
                        key={share.id}
                        className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                      >
                        <span className="text-lg shrink-0">
                          {entityEmoji(share.entityType, share.entityEmoji)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate">
                            {entityTitle(share)}
                          </p>
                          <p className="text-[11px] text-magy-muted truncate">
                            {t('community.shares.from')} {share.user.username || share.user.displayName || share.user.email} ·{' '}
                            {t(share.permission === 'EDIT' ? 'community.permission.edit' : 'community.permission.view')}
                          </p>
                        </div>
                        {share.entityType === 'PROJECT' && onNavigate ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text shrink-0"
                            onClick={() => onNavigate('projects')}
                          >
                            {t('community.shares.open')}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-lime-text shrink-0"
                            onClick={() => importShare(share)}
                          >
                            {t('community.shares.import')}
                          </Button>
                        )}
                    </div>
                  ))}
                  {receivedShares.length > recvPageSize && (
                    <Pagination
                      total={receivedShares.length}
                      page={safeRecvPage}
                      pageSize={recvPageSize}
                      onPageChange={setRecvPage}
                      onPageSizeChange={(size) => {
                        setRecvPageSize(size);
                        setRecvPage(1);
                      }}
                      pageSizes={[5, 10, 15]}
                    />
                  )}
                </div>
              )}
              </div>

              {sentShares.length > 0 && (
                <div>
                  <p className="text-xs text-magy-muted mb-1.5">{t('community.shares.byMe')}</p>
                  <div className="flex flex-col gap-1.5">
                    {sentItems.map((share) => (
                      <div
                        key={share.id}
                        className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                      >
                        <span className="text-lg shrink-0">
                          {entityEmoji(share.entityType, share.entityEmoji)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate">
                            {entityTitle(share)}
                          </p>
                          <p className="text-[11px] text-magy-muted truncate">
                            → {share.user.username || share.user.displayName || share.user.email} ·{' '}
                            {t(share.permission === 'EDIT' ? 'community.permission.edit' : 'community.permission.view')}
                          </p>
                        </div>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => void unshare(share.id)}
                          aria-label={t('community.shares.unshare')}
                          className="text-magy-muted hover:text-magy-error-text shrink-0"
                        >
                          <XIcon className="size-4" />
                        </Button>
                      </div>
                    ))}
                    {sentShares.length > sentPageSize && (
                      <Pagination
                        total={sentShares.length}
                        page={safeSentPage}
                        pageSize={sentPageSize}
                        onPageChange={setSentPage}
                        onPageSizeChange={(size) => {
                          setSentPageSize(size);
                          setSentPage(1);
                        }}
                        pageSizes={[5, 10, 15]}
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
