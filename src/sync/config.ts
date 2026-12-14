import { APP_CONFIG_KEYS } from '@/lib/db';
import { hashString } from '@/utils/hash';
import { stampNow } from './stamps';
import {
  APPLIED_INBOX_KEY,
  CONFIG_STAMPS_KEY,
  LEGACY_DEVICE,
  LEGACY_UPDATED_AT,
  type ConfigStamp,
  type ConfigStamps,
  type SyncRecord,
} from './types';

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
};

const isConfigKey = (key: string) => APP_CONFIG_KEYS.includes(key);

const stampFor = (hash: string, previous: ConfigStamp | undefined): ConfigStamp => {
  if (!previous) return { hash, updatedAt: LEGACY_UPDATED_AT, updatedBy: LEGACY_DEVICE };
  return previous.hash === hash ? previous : { hash, ...stampNow() };
};

const isUntouchedSince = (key: string, base: SyncRecord | undefined) => {
  const current = localStorage.getItem(key);
  return base ? current !== null && hashString(current) === hashString(String(base.value)) : current === null;
};

export const readConfigRecords = (): SyncRecord[] => {
  const stamps = readJson<ConfigStamps>(CONFIG_STAMPS_KEY, {});
  const nextStamps: ConfigStamps = {};
  const records: SyncRecord[] = [];
  for (const key of APP_CONFIG_KEYS) {
    const value = localStorage.getItem(key);
    if (value === null) continue;
    const stamp = stampFor(hashString(value), stamps[key]);
    nextStamps[key] = stamp;
    records.push({ id: key, value, updatedAt: stamp.updatedAt, updatedBy: stamp.updatedBy, deleted: false });
  }
  writeJson(CONFIG_STAMPS_KEY, nextStamps);
  return records;
};

export const applyConfigRecords = (merged: readonly SyncRecord[] = [], local: readonly SyncRecord[] = []): string[] => {
  const localById = new Map(local.map((record) => [record.id, record]));
  const incoming = merged.filter(
    (record) =>
      record !== localById.get(record.id) &&
      !record.deleted &&
      typeof record.value === 'string' &&
      isConfigKey(record.id) &&
      isUntouchedSince(record.id, localById.get(record.id))
  );
  if (incoming.length === 0) return [];
  const stamps = readJson<ConfigStamps>(CONFIG_STAMPS_KEY, {});
  for (const record of incoming) {
    const value = String(record.value);
    localStorage.setItem(record.id, value);
    stamps[record.id] = { hash: hashString(value), updatedAt: record.updatedAt, updatedBy: record.updatedBy };
  }
  writeJson(CONFIG_STAMPS_KEY, stamps);
  return incoming.map((record) => record.id);
};

export const readAppliedInbox = (): string[] => readJson<string[]>(APPLIED_INBOX_KEY, []);

export const writeAppliedInbox = (ids: readonly string[]): void => writeJson(APPLIED_INBOX_KEY, ids);

export const restoreConfigRecords = (records: readonly SyncRecord[] = []): void => {
  const stamps = readJson<ConfigStamps>(CONFIG_STAMPS_KEY, {});
  for (const record of records) {
    if (record.deleted || typeof record.value !== 'string' || !isConfigKey(record.id)) continue;
    localStorage.setItem(record.id, record.value);
    stamps[record.id] = { hash: hashString(record.value), ...stampNow() };
  }
  writeJson(CONFIG_STAMPS_KEY, stamps);
};
