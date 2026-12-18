import type { Table } from 'dexie';

const STAMP_FIELDS = ['updatedAt', 'updatedBy'] as const;

const queues = new WeakMap<object, Promise<unknown>>();

const withoutStamps = (row: object): string =>
  JSON.stringify(Object.fromEntries(Object.entries(row).filter(([key]) => !(STAMP_FIELDS as readonly string[]).includes(key))));

const write = async <T extends { id: string }>(table: Table<T, string>, rows: readonly T[]): Promise<void> => {
  const stored = await table.bulkGet(rows.map((row) => row.id));
  const changed = rows.filter((row, index) => {
    const current = stored[index];
    return !current || withoutStamps(current) !== withoutStamps(row);
  });
  if (changed.length > 0) await table.bulkPut(changed);
};

export const putChanged = <T extends { id: string }>(table: Table<T, string>, rows: readonly T[]): Promise<void> => {
  const previous = queues.get(table) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(() => write(table, rows));
  queues.set(table, next);
  return next;
};
