import { db, LOCAL_TABLE_NAMES } from '@/lib/db';
import { getDeviceName } from './device';
import { createFile, listBackupFiles, trashFile } from './driveApi';
import {
  BACKUP_DAY_KEY_PREFIX,
  BACKUP_DEVICE_KEY,
  BACKUP_DEVICE_MAX_LENGTH,
  BACKUP_FILE_PREFIX,
  BACKUP_LABEL_KEY,
  BACKUP_LABEL_MAX_LENGTH,
  BACKUP_MARKER_KEY,
  BACKUP_MARKER_VALUE,
  BACKUP_RETENTION,
  type DriveBackupFile,
  type SyncCounts,
  type SyncSnapshot,
  type SyncSnapshotMeta,
} from './types';

const pad = (value: number) => String(value).padStart(2, '0');

const dayOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const fileNameOf = (date: Date) => `${BACKUP_FILE_PREFIX}${dayOf(date)}_${pad(date.getHours())}-${pad(date.getMinutes())}.json`;

const liveCount = (snapshot: SyncSnapshot, table: string) =>
  (snapshot.collections[table] ?? []).filter((record) => !record.deleted).length;

const propertiesOf = (snapshot: SyncSnapshot, label: string): Record<string, string> => ({
  ...(label && { [BACKUP_LABEL_KEY]: label.slice(0, BACKUP_LABEL_MAX_LENGTH) }),
  [BACKUP_MARKER_KEY]: BACKUP_MARKER_VALUE,
  [BACKUP_DEVICE_KEY]: getDeviceName().slice(0, BACKUP_DEVICE_MAX_LENGTH),
  ...Object.fromEntries(LOCAL_TABLE_NAMES.map((name) => [name, String(liveCount(snapshot, name))])),
});

const toMeta = (file: DriveBackupFile): SyncSnapshotMeta => ({
  id: file.id,
  deviceName: file.appProperties?.[BACKUP_LABEL_KEY] ?? file.appProperties?.[BACKUP_DEVICE_KEY] ?? '',
  pushedAt: file.createdTime,
  counts: Object.fromEntries(
    LOCAL_TABLE_NAMES.map((name) => [name, Number(file.appProperties?.[name] ?? 0)])
  ) as SyncCounts,
  totalBytes: Number(file.size ?? 0),
});

const isUnnamed = (file: DriveBackupFile) => !file.appProperties?.[BACKUP_LABEL_KEY];

const newestFirst = (a: DriveBackupFile, b: DriveBackupFile) => b.createdTime.localeCompare(a.createdTime);

export const expiredBackups = (files: DriveBackupFile[], justCreated?: DriveBackupFile): DriveBackupFile[] => {
  const known = justCreated && !files.some((file) => file.id === justCreated.id) ? [...files, justCreated] : files;
  return known.filter(isUnnamed).sort(newestFirst).slice(BACKUP_RETENTION);
};

export const trimBackups = async (token: string, justCreated?: DriveBackupFile): Promise<void> => {
  const expired = expiredBackups(await listBackupFiles(token), justCreated);
  await Promise.allSettled(expired.map((file) => trashFile(token, file.id)));
};

export const listBackups = async (token: string): Promise<SyncSnapshotMeta[]> =>
  (await listBackupFiles(token)).map(toMeta);

export const saveBackup = async (
  token: string,
  snapshot: SyncSnapshot,
  content: string,
  label = ''
): Promise<void> => {
  const appProperties = propertiesOf(snapshot, label);
  const created = await createFile(token, content, fileNameOf(new Date()), appProperties);
  await trimBackups(token, { id: created.id, createdTime: new Date().toISOString(), appProperties });
};

export const ensureDailyBackup = async (
  token: string,
  load: () => Promise<{ snapshot: SyncSnapshot; content: string }>
): Promise<void> => {
  const key = `${BACKUP_DAY_KEY_PREFIX}${db.name}`;
  const today = dayOf(new Date());
  if (localStorage.getItem(key) === today) return;
  const files = await listBackupFiles(token);
  if (!files.some((file) => dayOf(new Date(file.createdTime)) === today)) {
    const { snapshot, content } = await load();
    await saveBackup(token, snapshot, content);
  }
  localStorage.setItem(key, today);
};
