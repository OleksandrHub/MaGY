/**
 * Shared substring search helpers.
 *
 * Firestore has no LIKE/substring queries, so partial search (by name,
 * email, title, …) is done locally over live data that already comes
 * from Firestore via onSnapshot. These helpers keep that logic identical
 * across modules.
 */

/** Trims and lowercases a raw query; empty string = no filtering. */
export const normalizeSearchQuery = (q: string): string => q.trim().toLowerCase();

/**
 * True when any of the given field values contains the query
 * (case-insensitive substring). `undefined` values are skipped.
 */
export const matchesSearchFields = (
  values: (string | undefined)[],
  query: string
): boolean => {
  const needle = normalizeSearchQuery(query);
  if (!needle) return true;
  return values.some((value) => (value ?? '').toLowerCase().includes(needle));
};

/**
 * Object version: picks searchable fields from the item, then matches.
 * Example: `matchesQueryFields(user, q, (u) => [u.email, u.username])`.
 */
export const matchesQueryFields = <T>(
  item: T,
  query: string,
  pick: (item: T) => (string | undefined)[]
): boolean => matchesSearchFields(pick(item), query);
