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
import { useAdminAccessStore } from '@/store/useAdminAccessStore';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import { fetchAdminUids, toRow } from './mappers';
import type { AdminUserRow } from '../types';

export type { AdminUserRow } from '../types';

interface AdminState {
  available: boolean;
  ready: boolean;
  canView: boolean;
  isAdmin: boolean;
  users: AdminUserRow[];
  init: (user: { uid: string; email: string }) => void;
  reset: () => void;
  promote: (uid: string, email: string) => Promise<void>;
  demote: (uid: string) => Promise<void>;
  setBanned: (uid: string, banned: boolean) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

export const useAdminStore = create<AdminState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (me: string) => {
    const db = getFirestoreDb();
    if (!db) return;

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

export const useAuthEmailRef = { current: '' };

useAdminStore.subscribe((state, previous) => {
  if (state.canView !== previous.canView) {
    useAdminAccessStore.getState().setCanView(state.canView);
  }
});
