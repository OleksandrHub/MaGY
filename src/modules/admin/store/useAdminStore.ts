import { create } from 'zustand';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  limit,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';

/** Emails that always act as super admins (from VITE_ADMIN_EMAILS). */
const SUPER_ADMIN_EMAILS: string[] = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);

/** A user row shown in the admin portal. */
export interface AdminUserRow {
  uid: string;
  email: string;
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
  private?: boolean;
  friendCount?: number;
  banned?: boolean;
  createdAt?: string;
  /** Whether the user has an admin doc (or is a super admin by email). */
  isAdmin: boolean;
}

interface AdminState {
  /** Firestore availability (false → portal shows the "unavailable" hint). */
  available: boolean;
  ready: boolean;
  /** Whether the signed-in user can open the portal at all. */
  canView: boolean;
  /** True when the user is admin via doc or super-admin email. */
  isAdmin: boolean;
  users: AdminUserRow[];
  searching: boolean;
  init: (user: { uid: string; email: string }) => void;
  reset: () => void;
  searchUsers: (query: string) => Promise<void>;
  /** Promotes a user to admin by writing an admins/{uid} doc. */
  promote: (uid: string, email: string) => Promise<void>;
  /** Removes the admins/{uid} doc. */
  demote: (uid: string) => Promise<void>;
  /** Bans/unbans a user by toggling the `banned` flag on their profile. */
  setBanned: (uid: string, banned: boolean) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

/** How long a Firestore read is allowed to run before giving up (ms). */
const TIMEOUT_MS = 6000;

/** Rejects with a timeout error when Firestore does not respond. */
const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Firestore request timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });

/** Probes are intentionally not used to drive `available`: a slow first
 * read must not stick the "unavailable" banner while live listeners work. */

/** Reads the current admins/{uid} docs and returns a Set of admin uids. */
const fetchAdminUids = async (db: Firestore): Promise<Set<string>> => {
  const set = new Set<string>();
  try {
    const snap = await getDocs(collection(db, 'admins'));
    snap.docs.forEach((d) => set.add(d.id));
  } catch {
    /* not admin / no access — empty set */
  }
  return set;
};

const toRow = (uid: string, data: Record<string, unknown>, adminUids: Set<string>, superUids: Set<string>): AdminUserRow => ({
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
    searching: false,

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

    searchUsers: async (search) => {
      const db = getFirestoreDb();
      const q = search.trim();
      if (!db || !q) {
        set({ users: [] });
        return;
      }
      set({ searching: true });
      try {
        const snap = await withTimeout(
          getDocs(
            query(
              collection(db, 'users'),
              where('email', '==', q.toLowerCase()),
              limit(25)
            )
          ),
          TIMEOUT_MS
        );
        const adminUids = await fetchAdminUids(db);
        const superUids = new Set(SUPER_ADMIN_EMAILS);
        set({
          users: snap.docs
            .map((d) => toRow(d.id, d.data() as Record<string, unknown>, adminUids, superUids))
            .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
        });
      } catch {
        // Search-only failure — must not flip the global `available` flag.
        set({ users: [] });
      } finally {
        set({ searching: false });
      }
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
