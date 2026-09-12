import { collection, getDocs, type Firestore } from 'firebase/firestore';
import type { AdminUserRow } from '../types';

/** Reads the current admins/{uid} docs and returns a Set of admin uids. */
export const fetchAdminUids = async (db: Firestore): Promise<Set<string>> => {
  const set = new Set<string>();
  try {
    const snap = await getDocs(collection(db, 'admins'));
    snap.docs.forEach((d) => set.add(d.id));
  } catch {
    /* not admin / no access — empty set */
  }
  return set;
};

/** Maps a Firestore `users/{uid}` doc into the admin portal row shape. */
export const toRow = (
  uid: string,
  data: Record<string, unknown>,
  adminUids: Set<string>,
  superUids: Set<string>
): AdminUserRow => ({
  uid,
  email: (data.email as string) ?? uid,
  username: (data.username as string) || undefined,
  displayName: (data.displayName as string) || undefined,
  avatarEmoji: (data.avatarEmoji as string) || undefined,
  avatarColor: (data.avatarColor as string) || undefined,
  private: (data.private as boolean) ?? false,
  friendCount: (data.friendCount as number) ?? 0,
  banned: (data.banned as boolean) ?? false,
  createdAt: (data.createdAt as string) || undefined,
  isAdmin: adminUids.has(uid) || superUids.has((data.email as string)?.toLowerCase() ?? ''),
});
