import { db, LOCAL_TABLE_NAMES, MaGYDatabase, SHARED_DB_NAME, switchToUserDatabase, type LocalTableName } from './db';

const withGuestDatabase = async <T>(read: (guest: MaGYDatabase) => Promise<T>): Promise<T> => {
  const guest = new MaGYDatabase(SHARED_DB_NAME);
  try {
    return await read(guest);
  } finally {
    guest.close();
  }
};

export const countGuestData = (): Promise<number> =>
  withGuestDatabase(async (guest) => {
    const counts = await Promise.all(LOCAL_TABLE_NAMES.map((name) => guest.table(name).count()));
    return counts.reduce((total, count) => total + count, 0);
  });

export const transferGuestData = async (uid: string): Promise<LocalTableName[]> => {
  const tables = await withGuestDatabase((guest) =>
    Promise.all(LOCAL_TABLE_NAMES.map(async (name) => ({ name, rows: await guest.table(name).toArray() })))
  );
  await switchToUserDatabase(uid);
  const changed: LocalTableName[] = [];
  for (const { name, rows } of tables) {
    const table = db.table(name);
    const existing = await table.bulkGet(rows.map((row) => row.id));
    const missing = rows.filter((_, index) => !existing[index]);
    if (missing.length === 0) continue;
    await table.bulkPut(missing);
    changed.push(name);
  }
  return changed;
};
