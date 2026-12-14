import { LEGACY_UPDATED_AT, type SyncRecord, type SyncSnapshot, type SyncStamp } from './types';

const isLegacy = (stamp: SyncStamp) => stamp.updatedAt === LEGACY_UPDATED_AT;

const contentOf = (stamp: SyncStamp) => JSON.stringify(stamp);

export const isNewer = (candidate: SyncStamp, current: SyncStamp): boolean => {
  if (candidate.updatedAt !== current.updatedAt) return candidate.updatedAt > current.updatedAt;
  if (candidate.updatedBy !== current.updatedBy) return candidate.updatedBy > current.updatedBy;
  return contentOf(candidate) > contentOf(current);
};

const remoteWins = (remote: SyncRecord, local: SyncRecord) =>
  isLegacy(remote) && isLegacy(local) ? contentOf(remote) !== contentOf(local) : isNewer(remote, local);

export const mergeCollection = (
  local: readonly SyncRecord[] = [],
  remote: readonly SyncRecord[] = []
): SyncRecord[] => {
  const byId = new Map(local.map((record) => [record.id, record]));
  for (const record of remote) {
    const current = byId.get(record.id);
    if (!current || remoteWins(record, current)) byId.set(record.id, record);
  }
  return [...byId.values()];
};

export const mergeSnapshot = (local: SyncSnapshot, remote: SyncSnapshot): SyncSnapshot => {
  const names = new Set([...Object.keys(local.collections), ...Object.keys(remote.collections)]);
  const collections = Object.fromEntries(
    [...names].map((name) => [name, mergeCollection(local.collections[name], remote.collections[name])])
  );
  const appliedInbox = [...new Set([...local.appliedInbox, ...remote.appliedInbox])];
  return { ...local, collections, appliedInbox };
};
