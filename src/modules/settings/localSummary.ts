import { loadAllData, LOCAL_TABLE_NAMES } from '@/lib/db';
import { sumCounts } from '@/sync/counts';
import type { SyncCounts } from '@/sync/types';
import type { LocalSummary } from './types';

export const summarizeLocal = async (): Promise<LocalSummary> => {
  const data = await loadAllData();
  const counts = Object.fromEntries(LOCAL_TABLE_NAMES.map((name) => [name, data[name].length])) as SyncCounts;
  return { counts, total: sumCounts(counts) };
};
