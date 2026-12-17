import {
  BACKUP_MARKER_KEY,
  BACKUP_MARKER_VALUE,
  DATA_FILE_MIME,
  DATA_FILE_NAME,
  DRIVE_API,
  DRIVE_UPLOAD_API,
  HttpStatus,
  RATE_LIMIT_DELAYS_MS,
  RATE_LIMIT_REASONS,
  type DriveBackupFile,
  type DriveFileMeta,
} from './types';

export class DriveApiError extends Error {
  readonly status: number;
  readonly reason: string;

  constructor(status: number, reason: string) {
    super(`drive ${status}: ${reason}`);
    this.status = status;
    this.reason = reason;
  }
}

const META_FIELDS = 'id,version';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const reasonOf = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as { error?: { errors?: { reason?: string }[]; message?: string } };
    return body.error?.errors?.[0]?.reason ?? body.error?.message ?? '';
  } catch {
    return '';
  }
};

const isRateLimited = (error: DriveApiError) =>
  error.status === HttpStatus.TooManyRequests ||
  (error.status === HttpStatus.Forbidden && (RATE_LIMIT_REASONS as readonly string[]).includes(error.reason));

const send = async (token: string, url: string, init: RequestInit = {}): Promise<Response> => {
  const response = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new DriveApiError(response.status, await reasonOf(response));
  return response;
};

const request = async (token: string, url: string, init?: RequestInit): Promise<Response> => {
  for (const delay of RATE_LIMIT_DELAYS_MS) {
    try {
      return await send(token, url, init);
    } catch (error) {
      if (!(error instanceof DriveApiError) || !isRateLimited(error)) throw error;
      await wait(delay);
    }
  }
  return send(token, url, init);
};

const toMeta = (file: { id: string; version: string | number }): DriveFileMeta => ({
  id: file.id,
  version: String(file.version),
});

export const findFile = async (token: string, name: string = DATA_FILE_NAME): Promise<DriveFileMeta | null> => {
  const params = new URLSearchParams({
    q: `name='${name}' and trashed=false`,
    spaces: 'drive',
    orderBy: 'modifiedTime desc',
    fields: `files(${META_FIELDS})`,
  });
  const response = await request(token, `${DRIVE_API}/files?${params}`);
  const { files } = (await response.json()) as { files: DriveFileMeta[] };
  return files.length > 0 ? toMeta(files[0]) : null;
};

export const createFile = async (
  token: string,
  content: string,
  name: string = DATA_FILE_NAME,
  appProperties?: Record<string, string>
): Promise<DriveFileMeta> => {
  const boundary = `magy-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name, mimeType: DATA_FILE_MIME, appProperties });
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    `Content-Type: ${DATA_FILE_MIME}`,
    '',
    content,
    `--${boundary}--`,
  ].join('\r\n');
  const response = await request(token, `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=${META_FIELDS}`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  return toMeta(await response.json());
};

export const getAccountEmail = async (token: string): Promise<string | null> => {
  const response = await request(token, `${DRIVE_API}/about?fields=user(emailAddress)`);
  const { user } = (await response.json()) as { user?: { emailAddress?: string } };
  return user?.emailAddress ?? null;
};

export const getMeta = async (token: string, fileId: string): Promise<DriveFileMeta> => {
  const response = await request(token, `${DRIVE_API}/files/${fileId}?fields=${META_FIELDS}`);
  return toMeta(await response.json());
};

export const readFile = async (token: string, fileId: string): Promise<string> => {
  const response = await request(token, `${DRIVE_API}/files/${fileId}?alt=media`);
  return response.text();
};

export const writeFile = async (token: string, fileId: string, content: string): Promise<DriveFileMeta> => {
  const response = await request(token, `${DRIVE_UPLOAD_API}/files/${fileId}?uploadType=media&fields=${META_FIELDS}`, {
    method: 'PATCH',
    headers: { 'Content-Type': DATA_FILE_MIME },
    body: content,
  });
  return toMeta(await response.json());
};

export const listBackupFiles = async (token: string): Promise<DriveBackupFile[]> => {
  const params = new URLSearchParams({
    q: `appProperties has { key='${BACKUP_MARKER_KEY}' and value='${BACKUP_MARKER_VALUE}' } and trashed=false`,
    spaces: 'drive',
    orderBy: 'createdTime desc',
    fields: 'files(id,createdTime,size,appProperties)',
  });
  const response = await request(token, `${DRIVE_API}/files?${params}`);
  const { files } = (await response.json()) as { files: DriveBackupFile[] };
  return files;
};

export const trashFile = async (token: string, fileId: string): Promise<void> => {
  await request(token, `${DRIVE_API}/files/${fileId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': DATA_FILE_MIME },
    body: JSON.stringify({ trashed: true }),
  });
};
