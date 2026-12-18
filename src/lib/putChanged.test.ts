import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { putChanged } from './putChanged';

interface Row {
  id: string;
  title: string;
  updatedAt?: string;
}

let table: Table<Row, string>;
let counter = 0;

beforeEach(() => {
  counter += 1;
  const database = new Dexie(`put-changed-test-${counter}`);
  database.version(1).stores({ rows: 'id' });
  table = database.table<Row, string>('rows');
});

describe('putChanged', () => {
  it('stores new rows', async () => {
    await putChanged(table, [{ id: 'a', title: 'first' }]);
    expect(await table.get('a')).toEqual({ id: 'a', title: 'first' });
  });

  it('writes only the rows whose content changed', async () => {
    await table.bulkPut([
      { id: 'a', title: 'first', updatedAt: '2026-12-17T10:00:00.000Z' },
      { id: 'b', title: 'second', updatedAt: '2026-12-17T10:00:00.000Z' },
    ]);
    const spy = vi.spyOn(table, 'bulkPut');
    await putChanged(table, [
      { id: 'a', title: 'first' },
      { id: 'b', title: 'changed' },
    ]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0].map((row) => row.id)).toEqual(['b']);
  });

  it('writes nothing when no row changed', async () => {
    await table.bulkPut([{ id: 'a', title: 'first', updatedAt: '2026-12-17T10:00:00.000Z' }]);
    const spy = vi.spyOn(table, 'bulkPut');
    await putChanged(table, [{ id: 'a', title: 'first' }]);
    expect(spy).not.toHaveBeenCalled();
  });

  it('applies two quick writes in order', async () => {
    const first = putChanged(table, [{ id: 'a', title: 'one' }]);
    const second = putChanged(table, [{ id: 'a', title: 'two' }]);
    await Promise.all([first, second]);
    expect((await table.get('a'))?.title).toBe('two');
  });
});
