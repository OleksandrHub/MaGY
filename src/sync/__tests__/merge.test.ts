import { describe, expect, it } from 'vitest';
import { mergeCollection, mergeSnapshot } from '../merge';
import { LEGACY_DEVICE, LEGACY_UPDATED_AT, SYNC_FILE_VERSION, SYNC_SCHEMA, type SyncRecord, type SyncSnapshot } from '../types';

const record = (id: string, updatedAt: string, updatedBy: string, extra: Record<string, unknown> = {}): SyncRecord => ({
  id,
  updatedAt,
  updatedBy,
  deleted: false,
  ...extra,
});

const snapshot = (collections: Record<string, SyncRecord[]>, appliedInbox: string[] = []): SyncSnapshot => ({
  schema: SYNC_SCHEMA,
  version: SYNC_FILE_VERSION,
  exportedAt: '',
  collections,
  appliedInbox,
});

const byId = (records: SyncRecord[]) => Object.fromEntries(records.map((item) => [item.id, item]));

describe('mergeCollection', () => {
  it('keeps the record with the newer updatedAt', () => {
    const local = record('a', '2026-12-17T10:00:00.000Z', 'web-1', { title: 'local' });
    const remote = record('a', '2026-12-17T11:00:00.000Z', 'web-2', { title: 'remote' });
    expect(byId(mergeCollection([local], [remote])).a.title).toBe('remote');
    expect(byId(mergeCollection([remote], [local])).a.title).toBe('remote');
  });

  it('picks the same winner on both sides when stamps tie', () => {
    const first = record('a', '2026-12-17T10:00:00.000Z', 'web-1', { title: 'first' });
    const second = record('a', '2026-12-17T10:00:00.000Z', 'web-2', { title: 'second' });
    expect(byId(mergeCollection([first], [second])).a.title).toBe(byId(mergeCollection([second], [first])).a.title);
  });

  it('lets any real edit beat a legacy record', () => {
    const legacy = record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE, { title: 'old' });
    const edited = record('a', '2026-12-17T10:00:00.000Z', 'web-1', { title: 'new' });
    expect(byId(mergeCollection([legacy], [edited])).a.title).toBe('new');
    expect(byId(mergeCollection([edited], [legacy])).a.title).toBe('new');
  });

  it('adopts the remote record when both sides are legacy and differ', () => {
    const local = record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE, { title: 'default' });
    const remote = record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE, { title: 'from file' });
    expect(byId(mergeCollection([local], [remote])).a.title).toBe('from file');
  });

  it('keeps the local object when both sides are legacy and identical', () => {
    const local = record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE, { title: 'same' });
    const remote = record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE, { title: 'same' });
    expect(mergeCollection([local], [remote])[0]).toBe(local);
  });

  it('lets a newer deletion beat an older record and an older deletion lose', () => {
    const live = record('a', '2026-12-17T10:00:00.000Z', 'web-1');
    const newerDeletion = { ...record('a', '2026-12-17T11:00:00.000Z', 'web-2'), deleted: true };
    const olderDeletion = { ...record('a', '2026-12-17T09:00:00.000Z', 'web-2'), deleted: true };
    expect(byId(mergeCollection([live], [newerDeletion])).a.deleted).toBe(true);
    expect(byId(mergeCollection([live], [olderDeletion])).a.deleted).toBe(false);
  });

  it('keeps records that exist on one side only', () => {
    const merged = mergeCollection([record('a', LEGACY_UPDATED_AT, LEGACY_DEVICE)], [record('b', LEGACY_UPDATED_AT, LEGACY_DEVICE)]);
    expect(merged.map((item) => item.id).sort()).toEqual(['a', 'b']);
  });

  it('keeps edits made to different records on two devices', () => {
    const base = '2026-12-17T08:00:00.000Z';
    const deviceA = [record('a', '2026-12-17T10:00:00.000Z', 'web-1', { done: true }), record('b', base, 'web-1', { done: false })];
    const deviceB = [record('a', base, 'web-1', { done: false }), record('b', '2026-12-17T11:00:00.000Z', 'web-2', { done: true })];
    const merged = byId(mergeCollection(deviceA, deviceB));
    expect(merged.a.done).toBe(true);
    expect(merged.b.done).toBe(true);
  });
});

describe('mergeSnapshot', () => {
  it('merges every collection and unions appliedInbox', () => {
    const local = snapshot({ tasks: [record('a', '2026-12-17T10:00:00.000Z', 'web-1')] }, ['x']);
    const remote = snapshot({ tasks: [record('b', '2026-12-17T10:00:00.000Z', 'web-2')], notes: [record('n', '2026-12-17T10:00:00.000Z', 'web-2')] }, ['y', 'x']);
    const merged = mergeSnapshot(local, remote);
    expect(merged.collections.tasks.map((item) => item.id).sort()).toEqual(['a', 'b']);
    expect(merged.collections.notes.map((item) => item.id)).toEqual(['n']);
    expect([...merged.appliedInbox].sort()).toEqual(['x', 'y']);
  });
});
