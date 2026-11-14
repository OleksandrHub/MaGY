import React, { useEffect, useMemo, useState } from 'react';
import {
  useSupportStore,
  useSupportUidRef,
  useSupportEmailRef,
  useSupportNameRef,
} from './store/useSupportStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { CloudOffIcon } from 'lucide-react';
import { EMPTY_DATE_RANGE } from '@/utils/dateRange';
import type { DateRange } from '@/utils/dateRange';
import { SuggestionForm } from './components/SuggestionForm';
import { SupportToolbar } from './components/SupportToolbar';
import { SuggestionGrid } from './components/SuggestionGrid';
import { DEFAULT_PAGE_SIZE, FILTER_ALL } from './types';
import { matchesFilters } from './utils';
import type { StatusFilter, TypeFilter } from './types';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isString } from '@/utils/uiState';

// #region Component

export const SupportModule: React.FC = () => {
  const t = useT();
  const { available, ready, isAdmin, suggestions } = useSupportStore();
  const authUser = useAuthStore((state) => state.user);
  const [search, setSearch] = usePersistedState('support.search', '', isString);
  const [statusFilter, setStatusFilter] = usePersistedState<StatusFilter>('support.status', FILTER_ALL, isString);
  const [typeFilter, setTypeFilter] = usePersistedState<TypeFilter>('support.type', FILTER_ALL, isString);
  const [dateRange, setDateRange] = usePersistedState<DateRange>('support.dateRange', EMPTY_DATE_RANGE);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const filtered = useMemo(
    () =>
      suggestions.filter((item) =>
        matchesFilters(item, { search, statusFilter, typeFilter, dateRange })
      ),
    [suggestions, statusFilter, typeFilter, dateRange, search]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleReset = () => {
    setSearch('');
    setStatusFilter(FILTER_ALL);
    setTypeFilter(FILTER_ALL);
    setDateRange(EMPTY_DATE_RANGE);
    setPage(1);
  };

  useEffect(() => {
    useSupportUidRef.current = authUser?.uid ?? '';
    useSupportEmailRef.current = authUser?.email ?? '';
    useSupportNameRef.current = useSettingsStore.getState().userName;
  }, [authUser?.uid, authUser?.email]);

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading">{t('support.title')}</h2>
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
          <SuggestionForm collapsible={suggestions.length > 0} />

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
              dateRange={dateRange}
              onDateRangeChange={(range) => {
                setDateRange(range);
                setPage(1);
              }}
              onReset={handleReset}
            />
          )}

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

// #endregion
