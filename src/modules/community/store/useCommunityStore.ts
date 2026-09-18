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
  type DocumentData,
  type Firestore,
  type Query,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { FriendRequestStatus, SharePermission } from '@/types';
import type { FriendRequest, Share, UserProfile } from '@/types';
import { getFirestoreDb } from '@/lib/firestore';
import { t } from '@/utils/i18n';
import { createUidRef } from '@/utils/storeRef';
import { withTimeout } from '@/utils/withTimeout';
import { sortByAtDesc } from '@/utils/sort';
import { DEFAULT_AVATAR_EMOJI } from '@/utils/ui';
import { AVATAR_FALLBACK_COLOR } from '@/utils/avatar';
import {
  COMMUNITY_COLLECTION,
  EMAIL_PATTERN,
  PROFILE_TIMEOUT_MS,
  SEARCH_RESULT_LIMIT,
  SEARCH_TIMEOUT_MS,
  ShareDirection,
} from '../types';
import type {
  CommunityState,
  CommunityUser,
  ShareDirection as ShareDirectionValue,
} from '../types';

export type { CommunityUser, FriendRequestWithUser, ShareWithUser } from '../types';

// #region Internal helpers

const emptyState = () => ({
  available: false,
  ready: false,
  profile: null as CommunityUser | null,
  friends: [] as CommunityUser[],
  incoming: [],
  outgoing: [],
  receivedShares: [],
  sentShares: [],
  searchResults: [] as CommunityUser[],
});

const usersRef = (db: Firestore) => collection(db, COMMUNITY_COLLECTION.Users);

const userRef = (db: Firestore, uid: string) => doc(db, COMMUNITY_COLLECTION.Users, uid);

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

const fetchProfiles = async (uids: string[]): Promise<Map<string, CommunityUser>> => {
  const db = getFirestoreDb();
  const map = new Map<string, CommunityUser>();
  if (!db) return map;
  await Promise.all(
    uids.map(async (uid) => {
      try {
        const snap = await getDoc(userRef(db, uid));
        if (snap.exists()) {
          map.set(uid, toCommunityUser(uid, snap.data() as Record<string, unknown>));
        }
      } catch {
        return;
      }
    })
  );
  return map;
};

const placeholderUser = (uid: string): CommunityUser => ({ uid, email: uid });

const withProfiles = async <T>(
  items: T[],
  uidOf: (item: T) => string
): Promise<(T & { user: CommunityUser })[]> => {
  const profiles = await fetchProfiles(items.map(uidOf));
  return sortByAtDesc(
    items.map((item) => ({
      ...item,
      user: profiles.get(uidOf(item)) ?? placeholderUser(uidOf(item)),
    })) as (T & { user: CommunityUser; at: string })[]
  );
};

const runWrite = async (action: () => Promise<unknown>, successKey?: string): Promise<boolean> => {
  try {
    await action();
    if (successKey) toast.success(t(successKey));
    return true;
  } catch {
    toast.error(t('community.error'));
    return false;
  }
};

const readUserField = async <T>(
  db: Firestore,
  uid: string,
  field: string,
  fallback: T
): Promise<T> => {
  const snap = await getDoc(userRef(db, uid));
  return snap.exists() ? (((snap.data()[field] as T) ?? fallback) as T) : fallback;
};

const isTakenByOther = async (
  db: Firestore,
  uid: string,
  field: 'username' | 'emails',
  value: string
): Promise<boolean> => {
  const clash = await getDocs(
    query(
      usersRef(db),
      field === 'username' ? where('username', '==', value) : where('emails', 'array-contains', value),
      limit(2)
    )
  );
  return clash.docs.some((d) => d.id !== uid);
};

// #endregion

// #region Store

export const useCommunityStore = create<CommunityState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const markUnavailable = () => set({ available: false, ready: true });

  const markAvailable = () => set({ available: true, ready: true });

  const subscribe = (user: { uid: string; email: string }) => {
    const db = getFirestoreDb();
    if (!db) {
      markUnavailable();
      return;
    }

    const me = user.uid;
    const requestsRef = collection(db, COMMUNITY_COLLECTION.FriendRequests);
    const sharesRef = collection(db, COMMUNITY_COLLECTION.Shares);

    const loadFriendLists = async (requests: FriendRequest[]) => {
      const mine = requests.filter(
        (r) =>
          r.status === FriendRequestStatus.Accepted &&
          (r.fromUserId === me || r.toUserId === me)
      );
      const friendUids = [
        ...new Set(mine.map((r) => (r.fromUserId === me ? r.toUserId : r.fromUserId))),
      ];
      const profiles = await fetchProfiles(friendUids);
      set({
        friends: friendUids
          .map((uid) => profiles.get(uid))
          .filter((p): p is CommunityUser => !!p),
      });
      const current = await readUserField(db, me, 'friendCount', 0).catch(() => 0);
      if (current !== friendUids.length) {
        updateDoc(userRef(db, me), { friendCount: friendUids.length }).catch(() => {});
      }
    };

    const loadPending = async (requests: FriendRequest[], toMe: boolean) => {
      const pending = requests.filter(
        (r) =>
          r.status === FriendRequestStatus.Pending &&
          (toMe ? r.toUserId === me : r.fromUserId === me)
      );
      const enriched = await withProfiles(pending, (r) => (toMe ? r.fromUserId : r.toUserId));
      set(toMe ? { incoming: enriched } : { outgoing: enriched });
    };

    const loadShares = async (shares: Share[], direction: ShareDirectionValue) => {
      const uidOf = (s: Share) =>
        direction === ShareDirection.Received ? s.ownerId : s.sharedWithId;
      const enriched = await withProfiles(shares, uidOf);
      set(
        direction === ShareDirection.Received
          ? { receivedShares: enriched }
          : { sentShares: enriched }
      );
    };

    const listen = <T,>(source: Query<DocumentData>, onData: (items: T[]) => void): Unsubscribe =>
      onSnapshot(
        source,
        (snap) => {
          onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
          markAvailable();
        },
        markUnavailable
      );

    unsubscribers.push(
      onSnapshot(
        userRef(db, me),
        (snap) => {
          if (snap.exists()) {
            set({ profile: toCommunityUser(me, snap.data() as Record<string, unknown>) });
          }
          markAvailable();
        },
        markUnavailable
      ),
      listen<FriendRequest>(query(requestsRef, where('fromUserId', '==', me)), (requests) => {
        void loadPending(requests, false);
        void loadFriendLists(requests);
      }),
      listen<FriendRequest>(query(requestsRef, where('toUserId', '==', me)), (requests) => {
        void loadPending(requests, true);
        void loadFriendLists(requests);
      }),
      listen<Share>(query(sharesRef, where('sharedWithId', '==', me)), (shares) => {
        void loadShares(shares, ShareDirection.Received);
      }),
      listen<Share>(query(sharesRef, where('ownerId', '==', me)), (shares) => {
        void loadShares(shares, ShareDirection.Sent);
      })
    );
  };

  const bootstrapProfile = async (db: Firestore, user: { uid: string; email: string }, displayName?: string) => {
    try {
      const myRef = userRef(db, user.uid);
      const mySnap = await withTimeout(getDoc(myRef), PROFILE_TIMEOUT_MS);
      const existing = mySnap.exists() ? (mySnap.data() as Partial<UserProfile>) : null;
      const email = user.email.toLowerCase();
      const fallbackName = user.email.split('@')[0];
      await setDoc(
        myRef,
        {
          email,
          emails: existing?.emails?.length
            ? existing.emails
            : [...new Set([email, ...(existing?.email ? [existing.email] : [])])],
          displayName: existing?.displayName ?? displayName ?? '',
          avatarEmoji: existing?.avatarEmoji ?? DEFAULT_AVATAR_EMOJI,
          avatarColor: existing?.avatarColor ?? AVATAR_FALLBACK_COLOR,
          private: existing?.private ?? false,
          stars: existing?.stars ?? [],
          friendCount: existing?.friendCount ?? 0,
          username:
            existing?.username ?? ((displayName ?? fallbackName).trim() || fallbackName),
        },
        { merge: true }
      );
    } catch {
      return;
    }
  };

  return {
    ...emptyState(),
    searching: false,

    init: (user, displayName) => {
      get().reset();
      const db = getFirestoreDb();
      useAuthUidRef.current = user?.uid ?? '';
      if (!db || !user.uid) {
        markUnavailable();
        return;
      }
      subscribe(user);
      void bootstrapProfile(db, user, displayName);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set(emptyState());
    },

    searchUsers: async (search) => {
      const db = getFirestoreDb();
      const needle = search.trim();
      if (!db || !needle) {
        set({ searchResults: [] });
        return;
      }
      set({ searching: true });
      try {
        const [byEmail, byUsername] = await withTimeout(
          Promise.all([
            getDocs(
              query(
                usersRef(db),
                where('emails', 'array-contains', needle.toLowerCase()),
                limit(SEARCH_RESULT_LIMIT)
              )
            ),
            getDocs(
              query(usersRef(db), where('username', '==', needle), limit(SEARCH_RESULT_LIMIT))
            ),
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
        set({ searchResults: [] });
      } finally {
        set({ searching: false });
      }
    },

    sendRequest: async (toUid) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        const targetSnap = await getDoc(userRef(db, toUid));
        const target = targetSnap.exists() ? (targetSnap.data() as Partial<UserProfile>) : null;
        if (target?.private && !(target.stars ?? []).includes(useAuthUidRef.current)) {
          toast.error(t('community.privateBlocked'));
          return;
        }
      } catch {
        toast.error(t('community.error'));
        return;
      }
      const ok = await runWrite(
        () =>
          addDoc(collection(db, COMMUNITY_COLLECTION.FriendRequests), {
            fromUserId: useAuthUidRef.current,
            toUserId: toUid,
            status: FriendRequestStatus.Pending,
            at: new Date().toISOString(),
          }),
        'toast.requestSent'
      );
      if (ok) set({ searchResults: [] });
    },

    respondRequest: async (requestId, accept) => {
      const db = getFirestoreDb();
      if (!db) return;
      await runWrite(
        () =>
          updateDoc(doc(db, COMMUNITY_COLLECTION.FriendRequests, requestId), {
            status: accept ? FriendRequestStatus.Accepted : FriendRequestStatus.Declined,
          }),
        accept ? 'toast.requestAccepted' : 'toast.requestDeclined'
      );
    },

    shareEntity: async (entityType, entityId, toUid, permission, snapshot) => {
      const db = getFirestoreDb();
      if (!db) return;
      const sharesRef = collection(db, COMMUNITY_COLLECTION.Shares);
      try {
        const existing = await getDocs(
          query(
            sharesRef,
            where('ownerId', '==', useAuthUidRef.current),
            where('sharedWithId', '==', toUid),
            where('entityId', '==', entityId)
          )
        );
        if (!existing.empty) {
          toast.info(t('toast.shareExists'));
          return;
        }
      } catch {
        toast.error(t('community.error'));
        return;
      }
      await runWrite(
        () =>
          addDoc(sharesRef, {
            ownerId: useAuthUidRef.current,
            sharedWithId: toUid,
            entityType,
            entityId,
            permission,
            entityTitle: snapshot?.title ?? '',
            at: new Date().toISOString(),
            ...(snapshot?.emoji ? { entityEmoji: snapshot.emoji } : {}),
            ...(snapshot?.content ? { entityContent: snapshot.content } : {}),
          }),
        'toast.shareSent'
      );
    },

    unshare: async (shareId) => {
      const db = getFirestoreDb();
      if (!db) return;
      await runWrite(
        () => deleteDoc(doc(db, COMMUNITY_COLLECTION.Shares, shareId)),
        'toast.shareRemoved'
      );
    },

    updateProfile: async (patch) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      if (!db || !uid) return { ok: false };
      try {
        const normalized: Record<string, unknown> = { ...patch };
        if (patch.username !== undefined) {
          const name = patch.username.trim();
          if (!name) return { ok: false, error: 'community.usernameEmpty' };
          if (await isTakenByOther(db, uid, 'username', name)) {
            return { ok: false, error: 'community.usernameTaken' };
          }
          normalized.username = name;
        }
        await updateDoc(userRef(db, uid), normalized);
        toast.success(t('toast.profileSaved'));
        return { ok: true };
      } catch {
        toast.error(t('community.error'));
        return { ok: false };
      }
    },

    addEmail: async (email) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      const clean = email.trim().toLowerCase();
      if (!db || !uid || !EMAIL_PATTERN.test(clean)) return false;
      try {
        const emails = await readUserField<string[]>(db, uid, 'emails', []);
        if (emails.includes(clean)) return true;
        if (await isTakenByOther(db, uid, 'emails', clean)) {
          toast.error(t('community.emailTaken'));
          return false;
        }
        await updateDoc(userRef(db, uid), { emails: [...emails, clean] });
        toast.success(t('toast.emailAdded'));
        return true;
      } catch {
        toast.error(t('community.error'));
        return false;
      }
    },

    removeEmail: async (email) => {
      const db = getFirestoreDb();
      const uid = useAuthUidRef.current;
      if (!db || !uid) return false;
      try {
        const emails = await readUserField<string[]>(db, uid, 'emails', []);
        if (emails.length <= 1) {
          toast.error(t('community.emailLast'));
          return false;
        }
        await updateDoc(userRef(db, uid), { emails: emails.filter((e) => e !== email) });
        toast.success(t('toast.emailRemoved'));
        return true;
      } catch {
        toast.error(t('community.error'));
        return false;
      }
    },

    toggleStar: async (uid) => {
      const db = getFirestoreDb();
      const me = useAuthUidRef.current;
      if (!db || !me || uid === me) return;
      try {
        const stars = await readUserField<string[]>(db, me, 'stars', []);
        await updateDoc(userRef(db, me), {
          stars: stars.includes(uid) ? stars.filter((s) => s !== uid) : [...stars, uid],
        });
      } catch {
        toast.error(t('community.error'));
      }
    },
  };
});

// #endregion

// #region Public API

export const useAuthUidRef = createUidRef();

export { SharePermission };

// #endregion
