import React, { useEffect, useMemo, useState } from 'react';
import { useSupportStore, useSupportUidRef, useSupportEmailRef, useSupportNameRef } from './store/useSupportStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { CloudOffIcon } from 'lucide-react';
import { SuggestionForm } from './components/SuggestionForm';
import { SupportToolbar } from './components/SupportToolbar';
import { SuggestionGrid } from './components/SuggestionGrid';
import { DEFAULT_PAGE_SIZE } from './constants';
import { matchesSuggestion } from './utils';
import type { StatusFilter, TypeFilter } from './types';

export const SupportModule: React.FC = () => {
  const t = useT();
  const { available, ready, isAdmin, suggestions } = useSupportStore();
  const authUser = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  /** Toolbar search + filters never destroy data: they only narrow the live list. */
  const filtered = useMemo(
    () =>
      suggestions.filter(
        (item) =>
          (statusFilter === 'ALL' || item.status === statusFilter) &&
          (typeFilter === 'ALL' || item.type === typeFilter) &&
          matchesSuggestion(item, search)
      ),
    [suggestions, statusFilter, typeFilter, search]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  /** Clamped page: survives list shrinkage without an effect. */
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleReset = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setPage(1);
  };

  /** Keep current user refs for Firestore writes. */
  useEffect(() => {
    useSupportUidRef.current = authUser?.uid ?? '';
    useSupportEmailRef.current = authUser?.email ?? '';
    useSupportNameRef.current = useSettingsStore.getState().userName;
  }, [authUser?.uid, authUser?.email]);

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('support.title')}</h2>
        <p className="text-xs text-magy-muted mt-1">{t('support.subtitle')}</p>
      </div>

      {ready && !available && (
        <div className="mb-6 rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-4 flex items-start gap-3">
          <CloudOffIcon className="size-5 text-magy-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-magy-warning-text">{t('support.unavailable')}</p>
            <p className="text-xs text-magy-warning-text/80 mt-1">{t('support.unavailableHint')}</p>
          </div>
        </div>
      )}

      {!ready ? (
        <p className="text-magy-muted">{t('support.loading')}</p>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Tool: new suggestion form (full-width, above the grid) */}
          <SuggestionForm />

          {/* Tool: search + status/type filters + counter */}
          {suggestions.length > 0 && (
            <SupportToolbar
              isAdmin={isAdmin}
              total={suggestions.length}
              filteredCount={filtered.length}
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              statusFilter={statusFilter}
              onStatusChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
              typeFilter={typeFilter}
              onTypeChange={(value) => {
                setTypeFilter(value);
                setPage(1);
              }}
              onReset={handleReset}
            />
          )}

          {/* Suggestion list — its own Masonry grid with pagination */}
          <SuggestionGrid
            total={suggestions.length}
            filtered={filtered}
            pageItems={pageItems}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            isAdmin={isAdmin}
          />
        </div>
      )}
    </div>
  );
};
