import { matchesQueryFields } from '@/utils/search';
import type { Suggestion } from './types';

/**
 * Substring match across title/description/author (case-insensitive).
 * The live list already comes from Firestore via onSnapshot —
 * Firestore itself has no LIKE/substring queries, so partial search
 * is done locally over that live data (same approach as the admin portal).
 */
export const matchesSuggestion = (item: Suggestion, q: string): boolean =>
  matchesQueryFields(item, q, (s) => [s.title, s.description, s.authorName, s.authorEmail]);
