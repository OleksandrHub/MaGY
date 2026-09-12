import { create } from 'zustand';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import { fetchAdminUids, toRow } from './mappers';
import type { AdminUserRow } from '../types';

/** Re-exported so existing `.../store/useAdminStore` type imports keep working. */
export type { AdminUserRow } from '../types';

interface AdminState {
  /** Firestore availability (false → portal shows the "unavailable" hint). */
  available: boolean;
  ready: boolean;
  /** Whether the signed-in user can open the portal at all. */
  canView: boolean;
  /** True when the user is admin via doc or super-admin email. */
  isAdmin: boolean;
  users: AdminUserRow[];
  init: (user: { uid: string; email: string }) => void;
  reset: () => void;
  /** Promotes a user to admin by writing an admins/{uid} doc. */
  promote: (uid: string, email: string) => Promise<void>;
  /** Removes the admins/{uid} doc. */
  demote: (uid: string) => Promise<void>;
  /** Bans/unbans a user by toggling the `banned` flag on their profile. */
  setBanned: (uid: string, banned: boolean) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

/** Probes are intentionally not used to drive `available`: a slow first
 * read must not stick the "unavailable" banner while live listeners work. */

export const useAdminStore = create<AdminState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (me: string) => {
    const db = getFirestoreDb();
    if (!db) return;

    /** Admin list drives the isAdmin flags and the user table.
     * Any successful snapshot recovers a previous sticky `available: false`. */
    unsubscribers.push(
      onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          const adminUids = new Set(snap.docs.map((d) => d.id));
          const meAdmin = adminUids.has(me) || SUPER_ADMIN_EMAILS.includes(useAuthEmailRef.current.toLowerCase());
          set((state) => ({
            isAdmin: meAdmin,
            canView: meAdmin,
            available: true,
            ready: true,
            users: state.users.map((row) => ({
              ...row,
              isAdmin: adminUids.has(row.uid) || SUPER_ADMIN_EMAILS.includes(row.email.toLowerCase()),
            })),
          }));
        },
        () => set({ available: false, ready: true })
      )
    );

    /** All profiles → the user table. */
    unsubscribers.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) => {
          void (async () => {
            const adminUids = await fetchAdminUids(db);
            const superUids = new Set(SUPER_ADMIN_EMAILS);
            set({
              users: snap.docs
                .map((d) => toRow(d.id, d.data() as Record<string, unknown>, adminUids, superUids))
                .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
              available: true,
              ready: true,
            });
          })();
        },
        () => set({ available: false, ready: true })
      )
    );
  };

  return {
    available: false,
    ready: false,
    canView: false,
    isAdmin: false,
    users: [],

    init: (user) => {
      get().reset();
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true, canView: false });
        return;
      }
      useAuthEmailRef.current = user.email;
      const isSuper = SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase());
      // Super admins can open the portal immediately; regular admins need the doc.
      set({ canView: isSuper, isAdmin: isSuper, ready: true });
      subscribe(user.uid);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set({
        available: false,
        ready: false,
        canView: false,
        isAdmin: false,
        users: [],
      });
    },

    promote: async (uid, email) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await setDoc(doc(db, 'admins', uid), {
          email: email.toLowerCase(),
          addedBy: useAuthEmailRef.current,
          at: new Date().toISOString(),
        });
        toast.success(t()('toast.adminAdded'));
      } catch {
        toast.error(t()('admin.error'));
      }
    },

    demote: async (uid) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'admins', uid));
        toast.success(t()('toast.adminRemoved'));
      } catch {
        toast.error(t()('admin.error'));
      }
    },

    setBanned: async (uid, banned) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await updateDoc(doc(db, 'users', uid), { banned });
        toast.success(t()(banned ? 'toast.userBanned' : 'toast.userUnbanned'));
      } catch {
        toast.error(t()('admin.error'));
      }
    },
  };
});

/** Holds the current user's email without importing the auth store (avoids cycles). */
export const useAuthEmailRef = { current: '' };
