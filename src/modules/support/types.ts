/** Suggestion lifecycle (NEW → REVIEWED → PLANNED → DONE / DECLINED). */
export type SuggestionStatus = 'NEW' | 'REVIEWED' | 'PLANNED' | 'DONE' | 'DECLINED';

/** What kind of feedback the user is submitting. */
export type SuggestionType = 'IDEA' | 'BUG' | 'IMPROVEMENT';

/** Status filter for the toolbar (`ALL` = no filtering). */
export type StatusFilter = SuggestionStatus | 'ALL';

/** Type filter for the toolbar (`ALL` = no filtering). */
export type TypeFilter = SuggestionType | 'ALL';

/** One comment on a suggestion (stored inline in the suggestion document). */
export interface SuggestionComment {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  text: string;
  at: string;
}

/** A feedback/suggestion item stored in Firestore `suggestions`. */
export interface Suggestion {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  /** Module this suggestion targets (module key, or empty for no module). */
  module: string;
  type: SuggestionType;
  title: string;
  description: string;
  status: SuggestionStatus;
  createdAt: string;
  updatedAt: string;
  /** Clarification thread — both the author and admins can comment. */
  comments?: SuggestionComment[];
}
