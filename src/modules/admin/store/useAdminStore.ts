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
import { getFirestoreDb } from '@/lib/firestore';
import { runFirestoreAction } from '@/utils/firestoreAction';
import { createEmailRef } from '@/utils/storeRef';
import { useAdminAccessStore } from '@/store/useAdminAccessStore';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import { fetchAdminUids, toRow } from './mappers';
import type { AdminState } from '../types';

export type { AdminUserRow, AdminState } from '../types';


// #region Store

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
      await runFirestoreAction(
        (db) =>
          setDoc(doc(db, 'admins', uid), {
            email: email.toLowerCase(),
            addedBy: useAuthEmailRef.current,
            at: new Date().toISOString(),
          }),
        { successKey: 'toast.adminAdded', errorKey: 'admin.error' }
      );
    },

    demote: async (uid) => {
      await runFirestoreAction((db) => deleteDoc(doc(db, 'admins', uid)), {
        successKey: 'toast.adminRemoved',
        errorKey: 'admin.error',
      });
    },

    setBanned: async (uid, banned) => {
      await runFirestoreAction((db) => updateDoc(doc(db, 'users', uid), { banned }), {
        successKey: banned ? 'toast.userBanned' : 'toast.userUnbanned',
        errorKey: 'admin.error',
      });
    },
  };
});

export const useAuthEmailRef = createEmailRef();

// #endregion

// #region Public API

useAdminStore.subscribe((state, previous) => {
  if (state.canView !== previous.canView) {
    useAdminAccessStore.getState().setCanView(state.canView);
  }
});

// #endregion
