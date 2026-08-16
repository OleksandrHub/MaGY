import { create } from 'zustand';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  getDocs,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import type { FriendRequest, Share } from '@/types';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';

/** Public profile of another user (mirror of `users/{uid}`). */
export interface CommunityUser {
  uid: string;
  email: string;
  displayName?: string;
}

export interface FriendRequestWithUser extends FriendRequest {
  /** Profile of the other party (sender for incoming, receiver for outgoing). */
  user: CommunityUser;
}

export interface ShareWithUser extends Share {
  /** Profile of the other party (owner for received, receiver for sent). */
  user: CommunityUser;
}

interface CommunityState {
  /** False when Firestore is unreachable/unconfigured — module shows a hint. */
  available: boolean;
  ready: boolean;
  friends: CommunityUser[];
  incoming: FriendRequestWithUser[];
  outgoing: FriendRequestWithUser[];
  receivedShares: ShareWithUser[];
  sentShares: ShareWithUser[];
  searchResults: CommunityUser[];
  searching: boolean;
  init: (user: { uid: string; email: string }, displayName?: string) => void;
  reset: () => void;
  searchUsers: (email: string) => Promise<void>;
  sendRequest: (toUid: string) => Promise<void>;
  respondRequest: (requestId: string, accept: boolean) => Promise<void>;
  shareEntity: (entityType: 'PROJECT' | 'TASK', entityId: string, toUid: string, permission: 'VIEW' | 'EDIT') => Promise<void>;
  unshare: (shareId: string) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

/** Reads the public profile docs for a list of uids. */
const fetchProfiles = async (uids: string[]): Promise<Map<string, CommunityUser>> => {
  const db = getFirestoreDb();
  const map = new Map<string, CommunityUser>();
  if (!db) return map;
  await Promise.all(
    uids.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) {
          const data = snap.data() as { email?: string; displayName?: string };
          map.set(uid, {
            uid,
            email: data.email ?? uid,
            displayName: data.displayName,
          });
        }
      } catch {
        /* profile missing — skip */
      }
    })
  );
  return map;
};

export const useCommunityStore = create<CommunityState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (user: { uid: string; email: string }) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }

    const me = user.uid;
    const requestsRef = collection(db, 'friendRequests');

    const loadFriendLists = async (requests: FriendRequest[]) => {
      const mine = requests.filter(
        (r) => r.status === 'ACCEPTED' && (r.fromUserId === me || r.toUserId === me)
      );
      const friendUids = [...new Set(mine.map((r) => (r.fromUserId === me ? r.toUserId : r.fromUserId)))];
      const profiles = await fetchProfiles(friendUids);
      set({
        friends: friendUids
          .map((uid) => profiles.get(uid))
          .filter((p): p is CommunityUser => !!p),
      });
    };

    const loadIncoming = async (requests: FriendRequest[]) => {
      const pending = requests.filter((r) => r.status === 'PENDING' && r.toUserId === me);
      const profiles = await fetchProfiles(pending.map((r) => r.fromUserId));
      set({
        incoming: pending
          .map((r) => ({ ...r, user: profiles.get(r.fromUserId) ?? { uid: r.fromUserId, email: r.fromUserId } }))
          .sort((a, b) => b.at.localeCompare(a.at)),
      });
    };

    const loadOutgoing = async (requests: FriendRequest[]) => {
      const pending = requests.filter((r) => r.status === 'PENDING' && r.fromUserId === me);
      const profiles = await fetchProfiles(pending.map((r) => r.toUserId));
      set({
        outgoing: pending
          .map((r) => ({ ...r, user: profiles.get(r.toUserId) ?? { uid: r.toUserId, email: r.toUserId } }))
          .sort((a, b) => b.at.localeCompare(a.at)),
      });
    };

    const loadShares = async (shares: Share[], direction: 'received' | 'sent') => {
      const uids = shares.map((s) => (direction === 'received' ? s.ownerId : s.sharedWithId));
      const profiles = await fetchProfiles(uids);
      const enriched = shares
        .map((s) => ({
          ...s,
          user: profiles.get(direction === 'received' ? s.ownerId : s.sharedWithId) ?? {
            uid: direction === 'received' ? s.ownerId : s.sharedWithId,
            email: direction === 'received' ? s.ownerId : s.sharedWithId,
          },
        }))
        .sort((a, b) => b.at.localeCompare(a.at));
      if (direction === 'received') set({ receivedShares: enriched });
      else set({ sentShares: enriched });
    };

    /** One listener per direction; all request docs of this user in one snapshot. */
    unsubscribers.push(
      onSnapshot(
        query(requestsRef, where('fromUserId', '==', me)),
        (snap) => {
          const requests = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest);
          void loadOutgoing(requests);
          void loadFriendLists(requests);
        },
        () => set({ available: false })
      ),
      onSnapshot(
        query(requestsRef, where('toUserId', '==', me)),
        (snap) => {
          const requests = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest);
          void loadIncoming(requests);
          void loadFriendLists(requests);
        },
        () => set({ available: false })
      ),
      onSnapshot(
        query(collection(db, 'shares'), where('sharedWithId', '==', me)),
        (snap) => {
          const shares = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Share);
          void loadShares(shares, 'received');
        },
        () => set({ available: false })
      ),
      onSnapshot(
        query(collection(db, 'shares'), where('ownerId', '==', me)),
        (snap) => {
          const shares = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Share);
          void loadShares(shares, 'sent');
        },
        () => set({ available: false })
      )
    );
    set({ available: true, ready: true });
  };

  return {
    available: false,
    ready: false,
    friends: [],
    incoming: [],
    outgoing: [],
    receivedShares: [],
    sentShares: [],
    searchResults: [],
    searching: false,

    init: (user, displayName) => {
      get().reset();
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      /** Ensure the user has a public profile so others can find them. */
      setDoc(
        doc(db, 'users', user.uid),
        { email: user.email.toLowerCase(), displayName: displayName ?? '', createdAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => set({ available: false }));
      subscribe(user);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set({
        available: false,
        ready: false,
        friends: [],
        incoming: [],
        outgoing: [],
        receivedShares: [],
        sentShares: [],
        searchResults: [],
      });
    },

    searchUsers: async (email) => {
      const db = getFirestoreDb();
      if (!db || !email.trim()) {
        set({ searchResults: [] });
        return;
      }
      set({ searching: true });
      try {
        const snap = await getDocs(
          query(collection(db, 'users'), where('email', '==', email.trim().toLowerCase()), limit(10))
        );
        const currentUid = useAuthUidRef.current;
        const friendUids = new Set(get().friends.map((f) => f.uid));
        const results: CommunityUser[] = snap.docs
          .filter((d) => d.id !== currentUid && !friendUids.has(d.id))
          .map((d) => {
            const data = d.data() as { email?: string; displayName?: string };
            return { uid: d.id, email: data.email ?? email, displayName: data.displayName };
          });
        set({ searchResults: results });
      } catch {
        set({ searchResults: [], available: false });
      } finally {
        set({ searching: false });
      }
    },

    sendRequest: async (toUid) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await addDoc(collection(db, 'friendRequests'), {
          fromUserId: useAuthUidRef.current,
          toUserId: toUid,
          status: 'PENDING',
          at: new Date().toISOString(),
        });
        set({ searchResults: [] });
        toast.success(t()('toast.requestSent'));
      } catch {
        toast.error(t()('community.error'));
      }
    },

    respondRequest: async (requestId, accept) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await updateDoc(doc(db, 'friendRequests', requestId), {
          status: accept ? 'ACCEPTED' : 'DECLINED',
        });
        toast.success(t()(accept ? 'toast.requestAccepted' : 'toast.requestDeclined'));
      } catch {
        toast.error(t()('community.error'));
      }
    },

    shareEntity: async (entityType, entityId, toUid, permission) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        /** Skip duplicates: same owner→user→entity. */
        const existing = await getDocs(
          query(
            collection(db, 'shares'),
            where('ownerId', '==', useAuthUidRef.current),
            where('sharedWithId', '==', toUid),
            where('entityId', '==', entityId)
          )
        );
        if (!existing.empty) {
          toast.info(t()('toast.shareExists'));
          return;
        }
        await addDoc(collection(db, 'shares'), {
          ownerId: useAuthUidRef.current,
          sharedWithId: toUid,
          entityType,
          entityId,
          permission,
          at: new Date().toISOString(),
        });
        toast.success(t()('toast.shareSent'));
      } catch {
        toast.error(t()('community.error'));
      }
    },

    unshare: async (shareId) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'shares', shareId));
        toast.success(t()('toast.shareRemoved'));
      } catch {
        toast.error(t()('community.error'));
      }
    },
  };
});

/** Holds the current user's uid without importing the auth store (avoids cycles). */
export const useAuthUidRef = { current: '' };
