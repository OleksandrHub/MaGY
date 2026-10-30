// #region Types

export type SyncReminder = (typeof SyncReminder)[keyof typeof SyncReminder];

// See docs/dev/sync-reminder.md.
export interface SyncMarkers {
  localChangeAt: number;
  syncedAt: number;
  snapshotId: string;
  baselinePending: boolean;
}

// #endregion

// #region Constants

export const SyncReminder = {
  None: 'none',
  Unsent: 'unsent',
  Outdated: 'outdated',
  Diverged: 'diverged',
} as const;

// #endregion
