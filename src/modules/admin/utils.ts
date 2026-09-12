import { matchesQueryFields } from '@/utils/search';
import type { AdminUserRow } from './types';

/**
 * Substring match across email/username/displayName (case-insensitive).
 * The live `users` list already comes from Firestore via onSnapshot —
 * Firestore itself has no LIKE/substring queries, so partial search
 * is done locally over that live data.
 */
export const matchesQuery = (user: AdminUserRow, q: string): boolean =>
  matchesQueryFields(user, q, (u) => [u.email, u.username, u.displayName]);

/** Counts for the toolbar stats (computed over the full live list). */
export const countStats = (users: AdminUserRow[]): { total: number; admins: number; banned: number } => ({
  total: users.length,
  admins: users.filter((u) => u.isAdmin).length,
  banned: users.filter((u) => u.banned).length,
});
