// #region Types

export type TimelineSortDirection =
  (typeof TimelineSortDirection)[keyof typeof TimelineSortDirection];

export const TimelineSortDirection = {
  Newest: 'newest',
  Oldest: 'oldest',
} as const;

// #endregion
