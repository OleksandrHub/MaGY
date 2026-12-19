import { describe, expect, it } from 'vitest';
import { expiredBackups } from '../backups';
import { BACKUP_LABEL_KEY, BACKUP_RETENTION, type DriveBackupFile } from '../types';

const backup = (id: string, day: number, label = ''): DriveBackupFile => ({
  id,
  createdTime: `2026-12-${String(day).padStart(2, '0')}T08:00:00.000Z`,
  appProperties: label ? { [BACKUP_LABEL_KEY]: label } : {},
});

const idsOf = (files: DriveBackupFile[]) => files.map((file) => file.id);

describe('expiredBackups', () => {
  it('keeps the newest five unnamed backups and expires the rest', () => {
    const files = [10, 9, 8, 7, 6, 5, 4].map((day) => backup(`d${day}`, day));
    expect(BACKUP_RETENTION).toBe(5);
    expect(idsOf(expiredBackups(files))).toEqual(['d5', 'd4']);
  });

  it('never expires a named backup and does not count it toward the five', () => {
    const files = [
      backup('named-old', 1, 'before refactor'),
      ...[10, 9, 8, 7, 6, 5].map((day) => backup(`d${day}`, day)),
    ];
    expect(idsOf(expiredBackups(files))).toEqual(['d5']);
  });

  it('counts a backup that Drive has not listed yet', () => {
    const listed = [9, 8, 7, 6, 5].map((day) => backup(`d${day}`, day));
    const justCreated = backup('d10', 10);
    expect(idsOf(expiredBackups(listed, justCreated))).toEqual(['d5']);
  });

  it('does not count the new backup twice when Drive already lists it', () => {
    const listed = [10, 9, 8, 7, 6].map((day) => backup(`d${day}`, day));
    expect(expiredBackups(listed, backup('d10', 10))).toEqual([]);
  });

  it('expires nothing when there are five or fewer', () => {
    expect(expiredBackups([3, 2, 1].map((day) => backup(`d${day}`, day)))).toEqual([]);
  });
});
