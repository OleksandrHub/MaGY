import { db, LOCAL_TABLE_NAMES } from '@/lib/db';
import { getDeviceName, type SyncSnapshotMeta } from '@/store/useSyncStore';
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
  type SyncSnapshot,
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
  ) as unknown as SyncSnapshotMeta['counts'],
  chunkCount: 1,
  totalBytes: Number(file.size ?? 0),
});

const dropExpired = async (token: string) => {
  const files = await listBackupFiles(token);
  const unnamed = files.filter((file) => !file.appProperties?.[BACKUP_LABEL_KEY]);
  await Promise.all(unnamed.slice(BACKUP_RETENTION).map((file) => trashFile(token, file.id)));
};

export const listBackups = async (token: string): Promise<SyncSnapshotMeta[]> =>
  (await listBackupFiles(token)).map(toMeta);

export const saveBackup = async (
  token: string,
  snapshot: SyncSnapshot,
  content: string,
  label = ''
): Promise<void> => {
  await createFile(token, content, fileNameOf(new Date()), propertiesOf(snapshot, label));
  await dropExpired(token);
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
