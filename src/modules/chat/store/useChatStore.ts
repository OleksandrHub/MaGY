import { create } from 'zustand';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  arrayUnion,
  limit,
  startAfter,
  writeBatch,
  type Firestore,
  type QueryDocumentSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import { createUidRef } from '@/utils/storeRef';
import { sortByAt } from '@/utils/sort';
import { isMissingIndex, isAccessDenied } from '@/utils/firestoreError';
import {
  CHAT_COLLECTION,
  CHAT_PAGE_SIZE,
  HEARTBEAT_MS,
  THREAD_PREVIEW_LIMIT,
  TYPING_MARK_LIMIT,
  TYPING_TTL_SECONDS,
} from '../types';
import type { ChatState, ChatTyping, DirectMessage, DmThread } from '../types';
import { dmChatKey, dmPeerUid } from '../utils';

// #region Internal helpers

const emptyState = () => ({
  available: false,
  ready: false,
  denied: false,
  threads: [] as DmThread[],
  messages: [] as DirectMessage[],
  hasMore: false,
  typingMarks: [] as ChatTyping[],
  peerUid: null as string | null,
  dockOpen: false,
  sending: false,
  loadingMore: false,
  incoming: null as DirectMessage | null,
});

const toDocs = <T,>(snap: { docs: QueryDocumentSnapshot<DocumentData>[] }): T[] =>
  snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);

const pairOf = (me: string, peerUid: string): string[] => [me, peerUid].sort();

const threadRef = (db: Firestore, key: string) => doc(db, CHAT_COLLECTION.DmThreads, key);

const messagesRef = (db: Firestore) => collection(db, CHAT_COLLECTION.DirectMessages);

const writeThreadPreview = (
  db: Firestore,
  key: string,
  participantUids: string[],
  preview: Record<string, unknown>
): void => {
  void setDoc(threadRef(db, key), { pairKey: key, participantUids, ...preview }, { merge: true }).catch(
    () => {}
  );
};

// #endregion

// #region Store

export const useChatStore = create<ChatState>((set, get) => {
  let globalUnsubs: Unsubscribe[] = [];
  let threadUnsub: Unsubscribe | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let oldestDoc: QueryDocumentSnapshot<DocumentData> | null = null;
  let pendingPeerUid: string | null = null;

  const beat = () => {
    const db = getFirestoreDb();
    const me = useChatUidRef.current;
    if (!db || !me) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    updateDoc(doc(db, CHAT_COLLECTION.Users, me), {
      onlineAt: new Date().toISOString(),
    }).catch(() => {});
  };

  const subscribeThread = (me: string, peerUid: string, ordered = true) => {
    threadUnsub?.();
    threadUnsub = null;
    const db = getFirestoreDb();
    if (!db) return;
    const key = dmChatKey(me, peerUid);
    threadUnsub = onSnapshot(
      query(
        messagesRef(db),
        where('participantUids', 'array-contains', me),
        where('pairKey', '==', key),
        ...(ordered ? [orderBy('at', 'desc')] : []),
        limit(CHAT_PAGE_SIZE)
      ),
      (snap) => {
        const tail = sortByAt(toDocs<DirectMessage>(snap));
        oldestDoc = snap.docs[snap.docs.length - 1] ?? null;
        const { messages: prevMessages, peerUid: openPeer } = get();

        const tailIds = new Set(tail.map((m) => m.id));
        const older = prevMessages.filter((m) => !tailIds.has(m.id) && m.at < (tail[0]?.at ?? ''));

        const prevIds = new Set(prevMessages.map((m) => m.id));
        const fresh = tail.filter((m) => !prevIds.has(m.id) && m.senderUid !== me);
        const newest = fresh[fresh.length - 1];

        set({
          messages: [...older, ...tail],
          hasMore: snap.docs.length >= CHAT_PAGE_SIZE,
          loadingMore: false,
          ...(newest && prevMessages.length > 0 ? { incoming: newest } : {}),
        });

        const last = tail[tail.length - 1];
        if (last && openPeer === peerUid && !get().threads.some((th) => th.pairKey === key)) {
          writeThreadPreview(db, key, pairOf(me, peerUid), {
            lastText: last.text,
            lastAt: last.at,
            lastSenderUid: last.senderUid,
            unread: {},
          });
        }
      },
      (error) => {
        if (ordered && isMissingIndex(error)) {
          subscribeThread(me, peerUid, false);
          return;
        }
        set({ loadingMore: false });
      }
    );
  };

  const subscribeThreads = (db: Firestore, me: string, ordered = true): Unsubscribe => {
    const unsub = onSnapshot(
      query(
        collection(db, CHAT_COLLECTION.DmThreads),
        where('participantUids', 'array-contains', me),
        ...(ordered ? [orderBy('lastAt', 'desc')] : []),
        limit(THREAD_PREVIEW_LIMIT)
      ),
      (snap) => {
        set({
          threads: toDocs<DmThread>(snap).sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
          available: true,
          ready: true,
          denied: false,
        });
      },
      (error) => {
        if (ordered && isMissingIndex(error)) {
          globalUnsubs = globalUnsubs.filter((u) => u !== unsub);
          globalUnsubs.push(subscribeThreads(db, me, false));
          return;
        }
        set({ available: false, ready: true, denied: isAccessDenied(error) });
      }
    );
    return unsub;
  };

  const subscribeGlobal = (me: string) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    globalUnsubs.push(
      subscribeThreads(db, me),
      onSnapshot(
        query(
          collection(db, CHAT_COLLECTION.Typing),
          where('memberUids', 'array-contains', me),
          limit(TYPING_MARK_LIMIT)
        ),
        (snap) => set({ typingMarks: toDocs<ChatTyping>(snap), available: true }),
        () => {}
      )
    );
  };

  const attachThread = (peerUid: string) => {
    const me = useChatUidRef.current;
    if (!me) {
      pendingPeerUid = peerUid;
      return;
    }
    pendingPeerUid = null;
    subscribeThread(me, peerUid);
    void get().markThreadRead(peerUid);
  };

  const syncPreviewAfterChange = async (db: Firestore, changedId: string) => {
    const { messages, peerUid } = get();
    if (!peerUid || !messages.some((m) => m.id === changedId)) return;
    const me = useChatUidRef.current;
    const rest = messages.filter((m) => m.id !== changedId);
    const last = rest[rest.length - 1];
    await setDoc(
      threadRef(db, dmChatKey(me, peerUid)),
      last
        ? { lastText: last.text, lastAt: last.at, lastSenderUid: last.senderUid }
        : { lastText: '', lastAt: new Date(0).toISOString(), lastSenderUid: me },
      { merge: true }
    );
  };

  return {
    ...emptyState(),

    init: (user) => {
      const openPeer = pendingPeerUid ?? get().peerUid;
      const wasOpen = get().dockOpen;
      get().reset();
      useChatUidRef.current = user?.uid ?? '';
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      subscribeGlobal(user.uid);
      beat();
      heartbeatTimer = setInterval(beat, HEARTBEAT_MS);
      if (wasOpen) set({ dockOpen: true });
      if (openPeer) {
        set({ peerUid: openPeer });
        attachThread(openPeer);
      }
    },

    reset: () => {
      globalUnsubs.forEach((unsubscribe) => unsubscribe());
      globalUnsubs = [];
      threadUnsub?.();
      threadUnsub = null;
      oldestDoc = null;
      pendingPeerUid = null;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      set(emptyState());
    },

    selectPeer: (uid) => {
      oldestDoc = null;
      set({ peerUid: uid, messages: [], hasMore: false });
      if (!uid) {
        threadUnsub?.();
        threadUnsub = null;
        return;
      }
      attachThread(uid);
    },

    setDockOpen: (open) => set({ dockOpen: open }),

    openDock: (peer) => {
      if (peer !== undefined) get().selectPeer(peer);
      set({ dockOpen: true });
    },

    loadMore: async () => {
      const { peerUid, loadingMore } = get();
      const db = getFirestoreDb();
      if (!peerUid || !db || loadingMore || !oldestDoc) return;
      const cursor = oldestDoc;
      set({ loadingMore: true });
      try {
        const snap = await getDocs(
          query(
            messagesRef(db),
            where('participantUids', 'array-contains', useChatUidRef.current),
            where('pairKey', '==', dmChatKey(useChatUidRef.current, peerUid)),
            orderBy('at', 'desc'),
            startAfter(cursor),
            limit(CHAT_PAGE_SIZE)
          )
        );
        const olderPage = sortByAt(toDocs<DirectMessage>(snap));
        if (snap.docs.length > 0) oldestDoc = snap.docs[snap.docs.length - 1];
        set((state) => ({
          messages: [...olderPage, ...state.messages],
          hasMore: snap.docs.length >= CHAT_PAGE_SIZE,
          loadingMore: false,
        }));
      } catch {
        set({ loadingMore: false });
      }
    },

    sendMessage: async (peerUid, text) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      const clean = text.trim();
      if (!db || !me || !clean) return false;
      set({ sending: true });
      try {
        const key = dmChatKey(me, peerUid);
        const now = new Date().toISOString();
        const meta = get().threads.find((th) => th.pairKey === key);
        const participantUids = pairOf(me, peerUid);
        const batch = writeBatch(db);
        batch.set(doc(messagesRef(db)), {
          participantUids,
          pairKey: key,
          senderUid: me,
          text: clean,
          at: now,
          readBy: [me],
        });
        batch.set(
          threadRef(db, key),
          {
            pairKey: key,
            participantUids,
            lastText: clean,
            lastAt: now,
            lastSenderUid: me,
            unread: {
              ...(meta?.unread ?? {}),
              [peerUid]: (meta?.unread[peerUid] ?? 0) + 1,
              [me]: 0,
            },
          },
          { merge: true }
        );
        await batch.commit();
        get().clearTyping(key);
        return true;
      } catch {
        return false;
      } finally {
        set({ sending: false });
      }
    },

    editMessage: async (id, text) => {
      const db = getFirestoreDb();
      const clean = text.trim();
      if (!db || !clean) return;
      try {
        await updateDoc(doc(db, CHAT_COLLECTION.DirectMessages, id), {
          text: clean,
          editedAt: new Date().toISOString(),
        });
        const { messages, peerUid } = get();
        const last = messages[messages.length - 1];
        if (last?.id === id && peerUid) {
          await setDoc(
            threadRef(db, dmChatKey(useChatUidRef.current, peerUid)),
            { lastText: clean, lastAt: last.at },
            { merge: true }
          );
        }
      } catch {
        return;
      }
    },

    deleteMessage: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await deleteDoc(doc(db, CHAT_COLLECTION.DirectMessages, id));
        await syncPreviewAfterChange(db, id);
      } catch {
        return;
      }
    },

    markThreadRead: async (peerUid) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      const unseen = get().messages.filter(
        (m) => dmPeerUid(m, me) === peerUid && m.senderUid !== me && !m.readBy.includes(me)
      );
      await Promise.all([
        ...unseen.map((m) =>
          updateDoc(doc(db, CHAT_COLLECTION.DirectMessages, m.id), {
            readBy: arrayUnion(me),
          }).catch(() => {})
        ),
        setDoc(
          threadRef(db, dmChatKey(me, peerUid)),
          { unread: { [me]: 0 } },
          { merge: true }
        ).catch(() => {}),
      ]);
    },

    setTyping: (chatKey, memberUids) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me || !get().available) return;
      const now = new Date();
      void setDoc(
        doc(db, CHAT_COLLECTION.Typing, `${chatKey}_${me}`),
        {
          chatKey,
          uid: me,
          at: now.toISOString(),
          memberUids,
          expireAt: new Date(now.getTime() + TYPING_TTL_SECONDS * 1000).toISOString(),
        },
        { merge: true }
      ).catch(() => {});
    },

    clearTyping: (chatKey) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      void deleteDoc(doc(db, CHAT_COLLECTION.Typing, `${chatKey}_${me}`)).catch(() => {});
    },

    clearIncoming: () => set({ incoming: null }),
  };
});

// #endregion

// #region Public API

export const useChatUidRef = createUidRef();

// #endregion
