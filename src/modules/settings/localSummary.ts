import { LOCAL_TABLE_NAMES, type LocalTableName } from '@/lib/db';
import { buildLocalPayload, sumCounts } from '@/store/useSyncStore';
import type { LocalSummary } from './types';

export const summarizeLocal = async (): Promise<LocalSummary> => {
  const payload = await buildLocalPayload();
  const counts = Object.fromEntries(LOCAL_TABLE_NAMES.map((name) => [name, payload[name].length])) as Record<LocalTableName, number>;
  return { counts, total: sumCounts(counts) };
};
