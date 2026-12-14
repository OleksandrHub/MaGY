import { DRIVE_OWNER_KEY_PREFIX } from './types';

export class ForeignDriveError extends Error {
  constructor() {
    super('magy-data.json belongs to another MaGY account');
  }
}

export const claimDriveFile = (fileId: string, owner: string): void => {
  const key = `${DRIVE_OWNER_KEY_PREFIX}${fileId}`;
  const current = localStorage.getItem(key);
  if (current && current !== owner) throw new ForeignDriveError();
  localStorage.setItem(key, owner);
};

export const forgetDriveOwner = (owner: string): void => {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(DRIVE_OWNER_KEY_PREFIX) && localStorage.getItem(key) === owner)
    .forEach((key) => localStorage.removeItem(key));
};
