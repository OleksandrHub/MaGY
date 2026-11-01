import React, { useMemo, useState } from 'react';
import { useAdminStore } from './store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldCheckIcon, CloudOffIcon, BanIcon } from 'lucide-react';
import { AdminToolbar } from './components/AdminToolbar';
import { UserGrid } from './components/UserGrid';
import { DEFAULT_PAGE_SIZE } from './constants';
import { countStats, matchesQuery } from './utils';
import { UserFilter } from './types';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf, isString } from '@/utils/uiState';

// #region Component

export const AdminModule: React.FC = () => {
  const t = useT();
  const { available, ready, canView, users } = useAdminStore();
  const authUser = useAuthStore((state) => state.user);
  const [search, setSearch] = usePersistedState('admin.search', '', isString);
  const [filter, setFilter] = usePersistedState<UserFilter>('admin.filter', UserFilter.All, isOneOf(UserFilter));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const { total, admins, banned } = countStats(users);

  const filtered = useMemo(() => {
    const byFilter =
      filter === UserFilter.Admins
        ? users.filter((u) => u.isAdmin)
        : filter === UserFilter.Banned
          ? users.filter((u) => u.banned)
          : users;
    return byFilter.filter((u) => matchesQuery(u, search));
  }, [users, filter, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  // Clamped so the view survives list shrinkage without an effect.
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleReset = () => {
    setSearch('');
    setFilter(UserFilter.All);
    setPage(1);
  };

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
        <>
          <AdminToolbar
            total={total}
            adminsCount={admins}
            bannedCount={banned}
            filteredCount={filtered.length}
            search={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            filter={filter}
            onFilterChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
            onReset={handleReset}
          />
          <UserGrid
            total={total}
            filtered={filtered}
            pageItems={pageItems}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            selfUid={authUser?.uid}
          />
        </>
      )}
    </div>
  );
};

// #endregion
