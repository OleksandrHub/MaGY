import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { installSyncStamps } from '../stamps';
import type { Tombstone } from '../types';

interface Row {
  id: string;
  title: string;
  updatedAt?: string;
  updatedBy?: string;
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 5));

let table: Table<Row, string>;
let tombstones: Tombstone[];
let counter = 0;

beforeEach(() => {
  counter += 1;
  const database = new Dexie(`stamps-test-${counter}`);
  database.version(1).stores({ rows: 'id' });
  table = database.table<Row, string>('rows');
  tombstones = [];
  installSyncStamps(table, 'tasks', async (tombstone) => {
    tombstones.push(tombstone);
  });
});

describe('installSyncStamps', () => {
  it('stamps a new record', async () => {
    await table.put({ id: 'a', title: 'first' });
    const stored = await table.get('a');
    expect(typeof stored?.updatedAt).toBe('string');
    expect(typeof stored?.updatedBy).toBe('string');
  });

  it('keeps the stamp when a record is rewritten with identical content', async () => {
    await table.put({ id: 'a', title: 'first' });
    const before = await table.get('a');
    await pause();
    await table.put({ id: 'a', title: 'first' });
    const after = await table.get('a');
    expect(after?.updatedAt).toBe(before?.updatedAt);
  });

  it('keeps the stamp when the whole list is written back and one record changed', async () => {
    await table.bulkPut([
      { id: 'a', title: 'first' },
      { id: 'b', title: 'second' },
    ]);
    const before = await table.toArray();
    await pause();
    await table.bulkPut([
      { id: 'a', title: 'first' },
      { id: 'b', title: 'changed' },
    ]);
    const after = Object.fromEntries((await table.toArray()).map((row) => [row.id, row]));
    const previous = Object.fromEntries(before.map((row) => [row.id, row]));
    expect(after.a.updatedAt).toBe(previous.a.updatedAt);
    expect(after.b.updatedAt === previous.b.updatedAt).toBe(false);
  });

  it('restamps a record whose content changed', async () => {
    await table.put({ id: 'a', title: 'first' });
    const before = await table.get('a');
    await pause();
    await table.update('a', { title: 'second' });
    const after = await table.get('a');
    expect(after?.updatedAt === before?.updatedAt).toBe(false);
  });

  it('records a tombstone when a record is deleted', async () => {
    await table.put({ id: 'a', title: 'first' });
    await table.delete('a');
    await pause();
    expect(tombstones.map((tombstone) => tombstone.id)).toEqual(['a']);
  });
});
