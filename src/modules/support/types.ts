import type { DateRange } from '@/utils/dateRange';

// #region Types

export type SuggestionStatus = (typeof SuggestionStatus)[keyof typeof SuggestionStatus];

export type SuggestionType = (typeof SuggestionType)[keyof typeof SuggestionType];

export type FilterAll = typeof FILTER_ALL;

export type StatusFilter = SuggestionStatus | FilterAll;

export type TypeFilter = SuggestionType | FilterAll;

export interface SuggestionComment {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  text: string;
  at: string;
}

export interface Suggestion {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  module: string;
  type: SuggestionType;
  title: string;
  description: string;
  status: SuggestionStatus;
  createdAt: string;
  updatedAt: string;
  comments?: SuggestionComment[];
}

export interface SuggestionInput {
  module: string;
  type: SuggestionType;
  title: string;
  description: string;
}

export interface SupportUser {
  uid: string;
  email: string;
  displayName?: string;
}

export interface SupportState {
  available: boolean;
  ready: boolean;
  isAdmin: boolean;
  suggestions: Suggestion[];
  submitting: boolean;
  init: (user: SupportUser) => void;
  reset: () => void;
  submitSuggestion: (input: SuggestionInput) => Promise<boolean>;
  setStatus: (id: string, status: SuggestionStatus) => Promise<void>;
  deleteSuggestion: (id: string) => Promise<void>;
  addComment: (id: string, text: string) => Promise<boolean>;
  deleteComment: (id: string, commentId: string) => Promise<void>;
}

export interface StatusStyle {
  badge: string;
  labelClass: string;
}

export interface ModuleOption {
  key: string;
  label: string;
}

// #endregion

// #region Props

export interface SupportToolbarProps {
  isAdmin: boolean;
  total: number;
  filteredCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  typeFilter: TypeFilter;
  onTypeChange: (value: TypeFilter) => void;
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  onReset: () => void;
}

export interface SuggestionGridProps {
  total: number;
  filtered: Suggestion[];
  pageItems: Suggestion[];
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  isAdmin: boolean;
}

export interface SuggestionCardProps {
  item: Suggestion;
  isAdmin: boolean;
}

export interface StatusBadgeProps {
  status: SuggestionStatus;
}

export interface DateFieldProps {
  label: string;
  value: string;
  placeholder: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}

// #endregion

// #region Constants

export const FILTER_ALL = 'ALL';

export const SuggestionStatus = {
  New: 'NEW',
  Reviewed: 'REVIEWED',
  Planned: 'PLANNED',
  Done: 'DONE',
  Declined: 'DECLINED',
} as const;

export const SuggestionType = {
  Idea: 'IDEA',
  Bug: 'BUG',
  Improvement: 'IMPROVEMENT',
} as const;

export const SUGGESTION_STATUSES: SuggestionStatus[] = [
  SuggestionStatus.New,
  SuggestionStatus.Reviewed,
  SuggestionStatus.Planned,
  SuggestionStatus.Done,
  SuggestionStatus.Declined,
];

export const SUGGESTION_TYPES: SuggestionType[] = [
  SuggestionType.Idea,
  SuggestionType.Bug,
  SuggestionType.Improvement,
];

export const DEFAULT_PAGE_SIZE = 12;

export const PAGE_SIZES = [8, 12, 24];

export const SUGGESTIONS_COLLECTION = 'suggestions';

export const FIRESTORE_TIMEOUT_MS = 6000;

export const NO_MODULE_KEY = '';

export const DEFAULT_MODULE_KEY = 'tasks';

export const FALLBACK_AUTHOR_NAME = 'User';

export const STATUS_STYLES: Record<SuggestionStatus, StatusStyle> = {
  [SuggestionStatus.New]: {
    badge: 'bg-magy-violet-primary! text-magy-dark-bg! font-bold',
    labelClass: 'text-magy-violet-text',
  },
  [SuggestionStatus.Reviewed]: {
    badge: 'bg-magy-teal-primary! text-magy-dark-bg! font-bold',
    labelClass: 'text-magy-teal-text',
  },
  [SuggestionStatus.Planned]: {
    badge: 'bg-magy-lime-primary! text-magy-dark-bg! font-bold',
    labelClass: 'text-magy-lime-text',
  },
  [SuggestionStatus.Done]: {
    badge: 'bg-magy-teal-secondary! text-magy-dark-bg! font-bold',
    labelClass: 'text-magy-teal-text',
  },
  [SuggestionStatus.Declined]: {
    badge: 'bg-magy-error! text-magy-dark-bg! font-bold',
    labelClass: 'text-magy-error-text',
  },
};

export const TYPE_STYLES: Record<SuggestionType, string> = {
  [SuggestionType.Idea]: 'bg-magy-surface-2 text-magy-violet-text border border-magy-violet-primary/40',
  [SuggestionType.Bug]: 'bg-magy-surface-2 text-magy-error-text border border-magy-error/50',
  [SuggestionType.Improvement]: 'bg-magy-surface-2 text-magy-teal-text border border-magy-teal-primary/40',
};

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';
export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';
export const SELECT_CLASS =
  'w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text';

// #endregion
