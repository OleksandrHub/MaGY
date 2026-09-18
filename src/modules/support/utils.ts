import { matchesQueryFields } from '@/utils/search';
import { matchesDateRange } from '@/utils/dateRange';
import type { DateRange } from '@/utils/dateRange';
import { FILTER_ALL } from './types';
import type { Suggestion, StatusFilter, TypeFilter } from './types';

// #region Types

export interface SuggestionFilters {
  search: string;
  statusFilter: StatusFilter;
  typeFilter: TypeFilter;
  dateRange: DateRange;
}

// #endregion

// #region Public API

export const matchesSuggestion = (item: Suggestion, q: string): boolean =>
  matchesQueryFields(item, q, (s) => [s.title, s.description, s.authorName, s.authorEmail]);

export const matchesFilters = (item: Suggestion, filters: SuggestionFilters): boolean =>
  (filters.statusFilter === FILTER_ALL || item.status === filters.statusFilter) &&
  (filters.typeFilter === FILTER_ALL || item.type === filters.typeFilter) &&
  matchesDateRange(item.createdAt, filters.dateRange) &&
  matchesSuggestion(item, filters.search);

// #endregion
