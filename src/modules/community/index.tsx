import React, { useEffect, useState } from 'react';
import { useCommunityStore, type CommunityUser } from './store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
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
} from 'lucide-react';
import { useAuthUidRef } from './store/useCommunityStore';

interface CommunityModuleProps {
  onNavigate?: (view: string) => void;
}

/** Avatar: colored circle with the first letter of the name/email. */
const Avatar: React.FC<{ user: CommunityUser }> = ({ user }) => {
  const initial = (user.displayName || user.email).charAt(0).toUpperCase();
  return (
    <span className="size-9 rounded-full bg-magy-violet-primary/20 border border-magy-violet-primary/40 flex items-center justify-center text-sm font-bold text-magy-violet-text shrink-0">
      {initial}
    </span>
  );
};

export const CommunityModule: React.FC<CommunityModuleProps> = ({ onNavigate }) => {
  const t = useT();
  const {
    available,
    ready,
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
  const [search, setSearch] = useState('');
  const [searchingEmail, setSearchingEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);

  /** Keep the current uid for Firestore writes without importing the auth store. */
  useEffect(() => {
    useAuthUidRef.current = authUser?.uid ?? '';
  }, [authUser?.uid]);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? id.slice(0, 8);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearchingEmail(search);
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
                  type="email"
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
                      <Avatar user={user} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate">
                          {user.displayName || t('community.noName')}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{user.email}</p>
                      </div>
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
                      <Avatar user={request.user} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate">
                          {request.user.displayName || t('community.noName')}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{request.user.email}</p>
                      </div>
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
                  {friends.map((friend) => (
                    <div
                      key={friend.uid}
                      className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                    >
                      <Avatar user={friend} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-magy-text truncate">
                          {friend.displayName || t('community.noName')}
                        </p>
                        <p className="text-[11px] text-magy-muted truncate">{friend.email}</p>
                      </div>
                    </div>
                  ))}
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
                        <Avatar user={request.user} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate">
                            {request.user.displayName || t('community.noName')}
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
                    {receivedShares.map((share) => (
                      <div
                        key={share.id}
                        className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                      >
                        <span className="text-lg shrink-0">{share.entityType === 'PROJECT' ? '📁' : '✅'}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate">
                            {share.entityType === 'PROJECT'
                              ? projectName(share.entityId)
                              : t('community.shares.task', { id: share.entityId.slice(0, 8) })}
                          </p>
                          <p className="text-[11px] text-magy-muted truncate">
                            {t('community.shares.from')} {share.user.displayName || share.user.email} ·{' '}
                            {t(share.permission === 'EDIT' ? 'community.permission.edit' : 'community.permission.view')}
                          </p>
                        </div>
                        {share.entityType === 'PROJECT' && onNavigate && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text shrink-0"
                            onClick={() => onNavigate('projects')}
                          >
                            {t('community.shares.open')}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {sentShares.length > 0 && (
                <div>
                  <p className="text-xs text-magy-muted mb-1.5">{t('community.shares.byMe')}</p>
                  <div className="flex flex-col gap-1.5">
                    {sentShares.map((share) => (
                      <div
                        key={share.id}
                        className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2"
                      >
                        <span className="text-lg shrink-0">{share.entityType === 'PROJECT' ? '📁' : '✅'}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-magy-text truncate">
                            {share.entityType === 'PROJECT'
                              ? projectName(share.entityId)
                              : t('community.shares.task', { id: share.entityId.slice(0, 8) })}
                          </p>
                          <p className="text-[11px] text-magy-muted truncate">
                            → {share.user.displayName || share.user.email} ·{' '}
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
