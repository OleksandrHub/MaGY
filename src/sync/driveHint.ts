import { getAccountEmail } from './driveApi';
import { DRIVE_HINT_KEY_PREFIX } from './types';

export const readDriveHint = (uid: string): string | undefined =>
  localStorage.getItem(`${DRIVE_HINT_KEY_PREFIX}${uid}`) ?? undefined;

export const rememberDriveAccount = async (token: string, uid: string): Promise<void> => {
  const email = await getAccountEmail(token).catch(() => null);
  if (email) localStorage.setItem(`${DRIVE_HINT_KEY_PREFIX}${uid}`, email);
};
