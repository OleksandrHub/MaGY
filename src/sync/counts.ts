import type { SyncCounts } from './types';

export const sumCounts = (counts: SyncCounts): number =>
  Object.values(counts).reduce((sum, count) => sum + count, 0);
