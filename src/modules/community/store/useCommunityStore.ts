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
import type { FriendRequest, Share, ShareEntityType, UserProfile } from '@/types';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';

/** Public profile of another user (mirror of `users/{uid}`). */
export interface CommunityUser {
  uid: string;
  email: string;
  emails?: string[];
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
  private?: boolean;
  stars?: string[];
  friendCount?: number;
  /** ISO timestamp of the last heartbeat (drives the online dot). */
  onlineAt?: string;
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
  /** My own public profile (mirrors `users/{uid}`). */
  profile: CommunityUser | null;
  friends: CommunityUser[];
  incoming: FriendRequestWithUser[];
  outgoing: FriendRequestWithUser[];
  receivedShares: ShareWithUser[];
  sentShares: ShareWithUser[];
  searchResults: CommunityUser[];
  searching: boolean;
  init: (user: { uid: string; email: string }, displayName?: string) => void;
  reset: () => void;
  searchUsers: (query: string) => Promise<void>;
  sendRequest: (toUid: string) => Promise<void>;
  respondRequest: (requestId: string, accept: boolean) => Promise<void>;
  shareEntity: (
    entityType: ShareEntityType,
    entityId: string,
    toUid: string,
    permission: 'VIEW' | 'EDIT',
    snapshot?: { title: string; emoji?: string; content?: string }
  ) => Promise<void>;
  unshare: (shareId: string) => Promise<void>;
  /** Updates my profile; returns false + error key when the username is taken. */
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
  addEmail: (email: string) => Promise<boolean>;
  removeEmail: (email: string) => Promise<boolean>;
  /** Adds/removes a uid from my stars (allows them to request me when private). */
  toggleStar: (uid: string) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

/** How long a Firestore search is allowed to run before giving up (ms). */
const SEARCH_TIMEOUT_MS = 8000;

/**
 * Resolves with the given promise's value, or rejects with a timeout error
 * when Firestore does not respond (e.g. the API is disabled in the console).
 */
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

/**
 * Maps a Firestore `users/{uid}` doc into the lightweight CommunityUser shape.
 */
const toCommunityUser = (uid: string, data: Record<string, unknown>): CommunityUser => ({
  uid,
  email: (data.email as string) ?? uid,
  emails: (data.emails as string[]) ?? [(data.email as string) ?? uid],
  username: (data.username as string) || undefined,
  displayName: (data.displayName as string) || undefined,
  avatarEmoji: (data.avatarEmoji as string) || undefined,
  avatarColor: (data.avatarColor as string) || undefined,
  private: (data.private as boolean) ?? false,
  stars: (data.stars as string[]) ?? [],
  friendCount: (data.friendCount as number) ?? 0,
  onlineAt: (data.onlineAt as string) || undefined,
});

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
          map.set(uid, toCommunityUser(uid, snap.data() as Record<string, unknown>));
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
      // Keep the denormalized friendCount on my profile in sync.
      getDoc(doc(db, 'users', me)).then((snap) => {
        const current = snap.exists() ? (snap.data().friendCount as number) ?? 0 : 0;
        if (current !== friendUids.length) {
          updateDoc(doc(db, 'users', me), { friendCount: friendUids.length }).catch(() => {});
        }
      }).catch(() => {});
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

    /** One listener per direction; all request docs of this user in one snapshot.
     * Any successful snapshot proves Firestore is reachable → recover
     * a previous sticky `available: false`. Only an actual listener error
     * marks the backend unavailable. */
    unsubscribers.push(
      onSnapshot(
        doc(db, 'users', me),
        (snap) => {
          if (snap.exists()) {
            set({ profile: toCommunityUser(me, snap.data() as Record<string, unknown>) });
          }
          set({ available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      ),
      onSnapshot(
        query(requestsRef, where('fromUserId', '==', me)),
        (snap) => {
          const requests = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest);
          void loadOutgoing(requests);
          void loadFriendLists(requests);
          set({ available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      ),
      onSnapshot(
        query(requestsRef, where('toUserId', '==', me)),
        (snap) => {
          const requests = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest);
          void loadIncoming(requests);
          void loadFriendLists(requests);
          set({ available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      ),
      onSnapshot(
        query(collection(db, 'shares'), where('sharedWithId', '==', me)),
        (snap) => {
          const shares = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Share);
          void loadShares(shares, 'received');
          set({ available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      ),
      onSnapshot(
        query(collection(db, 'shares'), where('ownerId', '==', me)),
        (snap) => {
          const shares = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Share);
          void loadShares(shares, 'sent');
          set({ available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      )
    );
  };

  return {
    available: false,
    ready: false,
    profile: null,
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
      // Always keep the uid ref in sync — share buttons live in other modules
      // (tasks, notes, goals) and rely on it being set after init.
      useAuthUidRef.current = user?.uid ?? '';
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      // Subscribe immediately; `ready` flips to true on the first
      // snapshot/error callback, so the UI shows loading — not the
      // "unavailable" banner — while Firestore is still answering.
      subscribe(user);
      // Profile bootstrap (merge, never clobbers existing fields) — best-effort.
      void (async () => {
        try {
          const myRef = doc(db, 'users', user.uid);
          const mySnap = await withTimeout(getDoc(myRef), 6000);
          const existing = mySnap.exists() ? (mySnap.data() as Partial<UserProfile>) : null;
          const base: Partial<UserProfile> = {
            email: user.email.toLowerCase(),
            emails: existing?.emails?.length
              ? existing.emails
              : Array.from(new Set([user.email.toLowerCase(), ...(existing?.email ? [existing.email] : [])])),
            displayName: existing?.displayName ?? displayName ?? '',
            avatarEmoji: existing?.avatarEmoji ?? '🙂',
            avatarColor: existing?.avatarColor ?? 'violet',
            private: existing?.private ?? false,
            stars: existing?.stars ?? [],
            friendCount: existing?.friendCount ?? 0,
          };
          // Claim a username from the settings name when the profile is fresh.
          if (!existing?.username) {
            base.username = (displayName ?? user.email.split('@')[0]).trim() || user.email.split('@')[0];
          } else {
            base.username = existing.username;
          }
          await setDoc(myRef, base, { merge: true });
        } catch {
          /* best-effort bootstrap — a slow/failed write must not flip the
             global `available` flag while live listeners work fine. */
        }
      })();
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set({
        available: false,
        ready: false,
        profile: null,
        friends: [],
        incoming: [],
        outgoing: [],
        receivedShares: [],
        sentShares: [],
        searchResults: [],
      });
    },

    searchUsers: async (search) => {
      const db = getFirestoreDb();
      const q = search.trim();
      if (!db || !q) {
        set({ searchResults: [] });
        return;
      }
      set({ searching: true });
      try {
        /** Guard against a disabled/unreachable Firestore API hanging forever. */
        const [byEmail, byUsername] = await withTimeout(
          Promise.all([
            getDocs(query(collection(db, 'users'), where('emails', 'array-contains', q.toLowerCase()), limit(10))),
            getDocs(query(collection(db, 'users'), where('username', '==', q), limit(10))),
          ]),
          SEARCH_TIMEOUT_MS
        );
        const currentUid = useAuthUidRef.current;
        const friendUids = new Set(get().friends.map((f) => f.uid));
        const seen = new Set<string>();
        const results: CommunityUser[] = [];
        for (const snap of [byEmail, byUsername]) {
          for (const d of snap.docs) {
            if (seen.has(d.id) || d.id === currentUid || friendUids.has(d.id)) continue;
            seen.add(d.id);
            results.push(toCommunityUser(d.id, d.data() as Record<string, unknown>));
          }
        }
        set({ searchResults: results });
      } catch {
        // Search-only failure — keep the global `available` flag driven
        // by live listeners so one slow query doesn't stick the banner.
        set({ searchResults: [] });
      } finally {
        set({ searching: false });
      }
    },

    sendRequest: async (toUid) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        // Private accounts only accept requests from users they have starred.
        const targetSnap = await getDoc(doc(db, 'users', toUid));
        const target = targetSnap.exists() ? (targetSnap.data() as Partial<UserProfile>) : null;
        if (target?.private && !(target.stars ?? []).includes(useAuthUidRef.current)) {
          toast.error(t()('community.privateBlocked'));
          return;
        }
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

    shareEntity: async (entityType, entityId, toUid, permission, snapshot) => {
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
        /** Firestore rejects undefined field values — strip them before writing. */
        const payload: Record<string, unknown> = {
          ownerId: useAuthUidRef.current,
          sharedWithId: toUid,
          entityType,
          entityId,
          permission,
          entityTitle: snapshot?.title ?? '',
          at: new Date().toISOString(),
        };
        if (snapshot?.emoji) payload.entityEmoji = snapshot.emoji;
        if (snapshot?.content) payload.entityContent = snapshot.content;
        await addDoc(collection(db, 'shares'), payload);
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

    updateProfile: async (patch) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      if (!db || !uid) return { ok: false };
      try {
        const normalized: Record<string, unknown> = { ...patch };
        // Username changes must be unique across the whole app.
        if (patch.username !== undefined) {
          const name = patch.username.trim();
          if (!name) return { ok: false, error: 'community.usernameEmpty' };
          const clash = await getDocs(
            query(collection(db, 'users'), where('username', '==', name), limit(2))
          );
          const takenByOther = clash.docs.some((d) => d.id !== uid);
          if (takenByOther) return { ok: false, error: 'community.usernameTaken' };
          normalized.username = name;
        }
        await updateDoc(doc(db, 'users', uid), normalized);
        toast.success(t()('toast.profileSaved'));
        return { ok: true };
      } catch {
        toast.error(t()('community.error'));
        return { ok: false };
      }
    },

    addEmail: async (email) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      const clean = email.trim().toLowerCase();
      if (!db || !uid || !/^\S+@\S+\.\S+$/.test(clean)) return false;
      try {
        const mySnap = await getDoc(doc(db, 'users', uid));
        const emails = mySnap.exists() ? ((mySnap.data().emails as string[]) ?? []) : [];
        if (emails.includes(clean)) return true;
        const clash = await getDocs(
          query(collection(db, 'users'), where('emails', 'array-contains', clean), limit(1))
        );
        const takenByOther = clash.docs.some((d) => d.id !== uid);
        if (takenByOther) {
          toast.error(t()('community.emailTaken'));
          return false;
        }
        await updateDoc(doc(db, 'users', uid), { emails: [...emails, clean] });
        toast.success(t()('toast.emailAdded'));
        return true;
      } catch {
        toast.error(t()('community.error'));
        return false;
      }
    },

    removeEmail: async (email) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      if (!db || !uid) return false;
      try {
        const mySnap = await getDoc(doc(db, 'users', uid));
        const emails = mySnap.exists() ? ((mySnap.data().emails as string[]) ?? []) : [];
        if (emails.length <= 1) {
          toast.error(t()('community.emailLast'));
          return false;
        }
        await updateDoc(doc(db, 'users', uid), { emails: emails.filter((e) => e !== email) });
        toast.success(t()('toast.emailRemoved'));
        return true;
      } catch {
        toast.error(t()('community.error'));
        return false;
      }
    },

    toggleStar: async (uid) => {
      const db = getFirestoreDb();
      const me = useAuthUidRef.current;
      if (!db || !me || uid === me) return;
      try {
        const mySnap = await getDoc(doc(db, 'users', me));
        const stars = mySnap.exists() ? ((mySnap.data().stars as string[]) ?? []) : [];
        const next = stars.includes(uid) ? stars.filter((s) => s !== uid) : [...stars, uid];
        await updateDoc(doc(db, 'users', me), { stars: next });
      } catch {
        toast.error(t()('community.error'));
      }
    },
  };
});

/** Holds the current user's uid without importing the auth store (avoids cycles). */
export const useAuthUidRef = { current: '' };
