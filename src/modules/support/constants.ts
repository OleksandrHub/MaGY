import type { SuggestionStatus, SuggestionType } from './types';

/** All valid statuses in display order. */
export const SUGGESTION_STATUSES: SuggestionStatus[] = ['NEW', 'REVIEWED', 'PLANNED', 'DONE', 'DECLINED'];

/** All valid feedback types. */
export const SUGGESTION_TYPES: SuggestionType[] = ['IDEA', 'BUG', 'IMPROVEMENT'];

/** Default page size of the suggestion grid. */
export const DEFAULT_PAGE_SIZE = 12;

/** Selectable page sizes of the suggestion grid. */
export const PAGE_SIZES = [8, 12, 24];

/** Brand palette per suggestion status. */
export const STATUS_STYLES: Record<SuggestionStatus, { badge: string; labelClass: string }> = {
  NEW: { badge: 'bg-magy-violet-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-violet-text' },
  REVIEWED: { badge: 'bg-magy-teal-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-teal-text' },
  PLANNED: { badge: 'bg-magy-lime-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-lime-text' },
  DONE: { badge: 'bg-magy-teal-secondary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-teal-text' },
  DECLINED: { badge: 'bg-magy-error! text-magy-dark-bg! font-bold', labelClass: 'text-magy-error-text' },
};

export const TYPE_STYLES: Record<SuggestionType, string> = {
  IDEA: 'bg-magy-surface-2 text-magy-violet-text border border-magy-violet-primary/40',
  BUG: 'bg-magy-surface-2 text-magy-error-text border border-magy-error/50',
  IMPROVEMENT: 'bg-magy-surface-2 text-magy-teal-text border border-magy-teal-primary/40',
};
