import React, { useState } from 'react';
import { useAdminStore, type AdminUserRow } from './store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  ShieldCheckIcon,
  SearchIcon,
  UsersIcon,
  CloudOffIcon,
  CrownIcon,
  BanIcon,
  CheckCircle2Icon,
} from 'lucide-react';

/** Avatar: colored circle with the first letter of the name/email. */
const AdminAvatar: React.FC<{ row: { email: string; username?: string; displayName?: string; avatarEmoji?: string; avatarColor?: string } }> = ({
  row,
}) => {
  const colorMap: Record<string, string> = {
    violet: '#BF7CE8',
    lime: '#C7EA46',
    teal: '#1ABC9C',
    pink: '#F472B6',
    blue: '#60A5FA',
    orange: '#FB923C',
  };
  const color = colorMap[row.avatarColor ?? 'violet'] ?? colorMap.violet;
  const emoji = row.avatarEmoji;
  const initial = (row.username || row.displayName || row.email).charAt(0).toUpperCase();
  return (
    <span
      className="size-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2"
      style={{ backgroundColor: color + '26', borderColor: color + '59', color }}
    >
      {emoji ?? initial}
    </span>
  );
};

/** One user as its own Pinterest-style card: avatar, badges, admin actions. */
const UserCard: React.FC<{ user: AdminUserRow; isSelf: boolean }> = ({ user, isSelf }) => {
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
                <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold px-1.5 py-0 text-[10px]">
                  <CrownIcon className="size-3" />
                </Badge>
              )}
              {user.banned && (
                <Badge className="bg-magy-error! text-magy-dark-bg! font-bold px-1.5 py-0 text-[10px]">
                  <BanIcon className="size-3" />
                </Badge>
              )}
            </p>
            <p className="text-[11px] text-magy-muted truncate">
              {user.email}
              {user.friendCount ? ` · ${t('admin.friends', { count: user.friendCount })}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isSelf ? (
            <span className="text-[11px] text-magy-muted flex-1">{t('admin.you')}</span>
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
              <div className="flex items-center gap-1.5 ml-auto">
                <Switch
                  checked={!!user.banned}
                  onCheckedChange={(v) => void setBanned(user.uid, v)}
                  aria-label={t('admin.ban')}
                  title={t('admin.ban')}
                />
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const AdminModule: React.FC = () => {
  const t = useT();
  const {
    available,
    ready,
    canView,
    isAdmin,
    users,
    searching,
    searchUsers,
  } = useAdminStore();
  const authUser = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const [searched, setSearched] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearched(true);
    void searchUsers(search);
  };

  const adminsCount = users.filter((u) => u.isAdmin).length;
  const bannedCount = users.filter((u) => u.banned).length;

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text flex items-center gap-2">
          <ShieldCheckIcon className="size-6 text-magy-lime-primary" />
          {t('admin.title')}
        </h2>
        <p className="text-xs text-magy-muted mt-1">{t('admin.subtitle')}</p>
      </div>

      {ready && !available && (
        <div className="mb-6 rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-4 flex items-start gap-3">
          <CloudOffIcon className="size-5 text-magy-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-magy-warning-text">{t('admin.unavailable')}</p>
            <p className="text-xs text-magy-warning-text/80 mt-1">{t('admin.unavailableHint')}</p>
          </div>
        </div>
      )}

      {!ready ? (
        <p className="text-magy-muted">{t('admin.loading')}</p>
      ) : !canView ? (
        <Card className="bg-magy-surface border-magy-border text-magy-text">
          <CardContent className="py-8 text-center">
            <BanIcon className="size-8 text-magy-muted mx-auto mb-2" />
            <p className="text-sm text-magy-muted">{t('admin.denied')}</p>
          </CardContent>
        </Card>
      ) : (
        <Masonry>
          {/* Stats */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
                <UsersIcon className="size-4 text-magy-violet-primary" />
                {t('admin.stats.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
                <p className="text-2xl font-heading text-magy-lime-text">{users.length}</p>
                <p className="text-xs text-magy-muted">{t('admin.stats.users')}</p>
              </div>
              <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
                <p className="text-2xl font-heading text-magy-violet-text">{adminsCount}</p>
                <p className="text-xs text-magy-muted">{t('admin.stats.admins')}</p>
              </div>
              <div className="flex-1 min-w-28 rounded-lg bg-magy-surface-2 px-3 py-2.5">
                <p className="text-2xl font-heading text-magy-error-text">{bannedCount}</p>
                <p className="text-xs text-magy-muted">{t('admin.stats.banned')}</p>
              </div>
            </CardContent>
          </Card>

          {/* User search */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
                <ShieldCheckIcon className="size-4 text-magy-teal-primary" />
                {t('admin.users.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  type="email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('admin.users.searchPlaceholder')}
                  className="bg-magy-surface-2 border-magy-border text-magy-text"
                />
                <Button
                  type="submit"
                  disabled={searching}
                  className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold shrink-0"
                >
                  {searching ? '…' : <SearchIcon className="size-4" />}
                </Button>
              </form>
              {isAdmin && (
                <p className="text-[11px] text-magy-muted flex items-center gap-1">
                  <CheckCircle2Icon className="size-3 text-magy-lime-primary" />
                  {t('admin.users.hint')}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Users — each user is its own Pinterest-style card */}
          {users.length === 0 ? (
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardContent className="py-6 text-center">
                <p className="text-sm text-magy-muted">
                  {searched ? t('admin.users.emptySearch') : t('admin.users.empty')}
                </p>
              </CardContent>
            </Card>
          ) : (
            users.map((user) => <UserCard key={user.uid} user={user} isSelf={user.uid === authUser?.uid} />)
          )}
        </Masonry>
      )}
    </div>
  );
};
