import { matchesQueryFields } from '@/utils/search';
import type { AdminUserRow, UserStats } from './types';

// #region Public API

// Substring search runs locally over the live list — Firestore has no LIKE.
export const matchesQuery = (user: AdminUserRow, q: string): boolean =>
  matchesQueryFields(user, q, (u) => [u.email, u.username, u.displayName]);

export const countStats = (users: AdminUserRow[]): UserStats => ({
  total: users.length,
  admins: users.filter((u) => u.isAdmin).length,
  banned: users.filter((u) => u.banned).length,
});

// #endregion
