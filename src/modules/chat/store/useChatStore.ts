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
  type QueryDocumentSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import type { DirectMessage, ChatTyping, DmThread } from '@/types';
import { CHAT_PAGE_SIZE, HEARTBEAT_MS, TYPING_TTL_SECONDS } from '../constants';
import { dmChatKey, dmPeerUid, isMissingIndex, sortByAt } from '../utils';

interface ChatState {
  /** False when Firestore is unreachable/unconfigured. */
  available: boolean;
  ready: boolean;
  /** True when the server explicitly rejected access (rules not deployed). */
  denied: boolean;
  /** Thread previews (one tiny doc per pair) — drives the peer list. */
  threads: DmThread[];
  /** Open thread, chronological (oldest first) — newest page plus any older pages loaded. */
  messages: DirectMessage[];
  /** True when the open thread may have older messages left to load. */
  hasMore: boolean;
  /** Every typing mark visible to me (filtered by chatKey + freshness in UI). */
  typingMarks: ChatTyping[];
  /** Currently open 1-on-1 peer (uid) or null. */
  peerUid: string | null;
  /** Floating dock visibility (global chat lives outside modules). */
  dockOpen: boolean;
  sending: boolean;
  loadingMore: boolean;
  /**
   * The newest message that just arrived from someone else while its thread
   * wasn't the open one (or the dock was closed) — the toast layer watches
   * this to offer a quick "Open" action. Cleared once shown.
   */
  incoming: DirectMessage | null;
  init: (user: { uid: string }) => void;
  reset: () => void;
  selectPeer: (uid: string | null) => void;
  setDockOpen: (open: boolean) => void;
  /** Opens the dock on a thread (used by the 💬 buttons in Community). */
  openDock: (peerUid?: string | null) => void;
  /** Loads one older page and prepends it to the open thread. */
  loadMore: () => Promise<void>;
  sendMessage: (peerUid: string, text: string) => Promise<boolean>;
  editMessage: (id: string, text: string) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  /** Marks the whole thread with a peer as read by me. */
  markThreadRead: (peerUid: string) => Promise<void>;
  /** Publishes my typing mark for a chat (throttled by the caller). */
  setTyping: (chatKey: string, memberUids: string[]) => void;
  clearTyping: (chatKey: string) => void;
  /** Clears the pending toast notification once it has been shown/handled. */
  clearIncoming: () => void;
}

export const useChatStore = create<ChatState>((set, get) => {
  let globalUnsubs: Unsubscribe[] = [];
  let threadUnsub: Unsubscribe | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  /** Oldest doc loaded in the open thread — the cursor for "load older". */
  let oldestDoc: QueryDocumentSnapshot<DocumentData> | null = null;

  /** Best-effort presence heartbeat — never touches `available` (listeners own it). */
  const beat = () => {
    const db = getFirestoreDb();
    const me = useChatUidRef.current;
    if (!db || !me) return;
    updateDoc(doc(db, 'users', me), { onlineAt: new Date().toISOString() }).catch(() => {});
  };

  /**
   * Live tail of one thread — always the newest CHAT_PAGE_SIZE messages.
   * `onSnapshot` keeps the UI in sync automatically; older pages are loaded
   * separately (once, via getDocs + startAfter) and merged in below the tail.
   */
  const subscribeThread = (me: string, peerUid: string, ordered = true) => {
    threadUnsub?.();
    threadUnsub = null;
    const db = getFirestoreDb();
    if (!db) return;
    const key = dmChatKey(me, peerUid);
    threadUnsub = onSnapshot(
      query(
        collection(db, 'directMessages'),
        where('pairKey', '==', key),
        ...(ordered ? [orderBy('at', 'desc')] : []),
        limit(CHAT_PAGE_SIZE)
      ),
      (snap) => {
        const tail = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DirectMessage)
        );
        oldestDoc = snap.docs[snap.docs.length - 1] ?? null;
        const { messages: prevMessages, peerUid: openPeer } = get();
        /** Older pages already loaded (below the live tail) stay put; only the
         * tail itself is replaced by the fresh snapshot. */
        const olderIds = new Set(tail.map((m) => m.id));
        const older = prevMessages.filter((m) => !olderIds.has(m.id) && m.at < (tail[0]?.at ?? ''));
        const messages = [...older, ...tail];

        /** Surface a toast for a genuinely new incoming message (not my own,
         * not the initial page load, not while its thread is the open one
         * with the dock visible). */
        const prevIds = new Set(prevMessages.map((m) => m.id));
        const fresh = tail.filter((m) => !prevIds.has(m.id) && m.senderUid !== me);
        const newest = fresh[fresh.length - 1];
        if (newest && prevMessages.length > 0) {
          set({ incoming: newest });
        }

        set({ messages, hasMore: snap.docs.length >= CHAT_PAGE_SIZE, loadingMore: false });
        /** Backfill the preview for threads started before previews existed. */
        const last = tail[tail.length - 1];
        if (last && openPeer === peerUid && !get().threads.some((th) => th.pairKey === key)) {
          void setDoc(
            doc(db, 'dmThreads', key),
            {
              pairKey: key,
              participantUids: [me, peerUid].sort(),
              lastText: last.text,
              lastAt: last.at,
              lastSenderUid: last.senderUid,
              unread: {},
            },
            { merge: true }
          ).catch(() => {});
        }
      },
      (error) => {
        /** Index not built yet → same query without orderBy (sorted locally). */
        if (ordered && isMissingIndex(error)) {
          subscribeThread(me, peerUid, false);
          return;
        }
        set({ loadingMore: false });
      }
    );
  };

  /** Distinguishes «server rejected access» (stale rules) from «no link». */
  const isDenied = (error: unknown): boolean => {
    const code = (error as { code?: string })?.code ?? '';
    return code === 'permission-denied' || code === 'unauthenticated';
  };

  /** Thread previews (retried without orderBy when the index isn't built). */
  const subscribeThreads = (db: NonNullable<ReturnType<typeof getFirestoreDb>>, me: string, ordered = true) => {
    const unsub = onSnapshot(
      query(
        collection(db, 'dmThreads'),
        where('participantUids', 'array-contains', me),
        ...(ordered ? [orderBy('lastAt', 'desc')] : []),
        limit(50)
      ),
      (snap) => {
        const threads = (
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DmThread)
        ).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
        set({
          threads,
          available: true,
          ready: true,
          denied: false,
        });
      },
      (error) => {
        /** Index not built yet → same query without orderBy (sorted locally). */
        if (ordered && isMissingIndex(error)) {
          globalUnsubs = globalUnsubs.filter((u) => u !== unsub);
          globalUnsubs.push(subscribeThreads(db, me, false));
          return;
        }
        set({ available: false, ready: true, denied: isDenied(error) });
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
      /** All typing marks I may see (DM pairs + project chats I belong to). */
      onSnapshot(
        query(collection(db, 'chatTyping'), where('memberUids', 'array-contains', me), limit(100)),
        (snap) => {
          set({
            typingMarks: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ChatTyping),
            available: true,
          });
        },
        () => {}
      )
    );
  };

  return {
    available: false,
    ready: false,
    denied: false,
    threads: [],
    messages: [],
    hasMore: false,
    typingMarks: [],
    peerUid: null,
    dockOpen: false,
    sending: false,
    loadingMore: false,
    incoming: null,

    /** Called once, right after a real, logged-in login — never when the
     * Community module is simply toggled off/on (App.tsx handles that by
     * calling init/reset directly around the module flag). */
    init: (user) => {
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
    },

    reset: () => {
      globalUnsubs.forEach((unsubscribe) => unsubscribe());
      globalUnsubs = [];
      threadUnsub?.();
      threadUnsub = null;
      oldestDoc = null;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      set({
        available: false,
        ready: false,
        denied: false,
        threads: [],
        messages: [],
        hasMore: false,
        typingMarks: [],
        peerUid: null,
        dockOpen: false,
        sending: false,
        loadingMore: false,
        incoming: null,
      });
    },

    selectPeer: (uid) => {
      oldestDoc = null;
      set({ peerUid: uid, messages: [], hasMore: false });
      const me = useChatUidRef.current;
      if (uid && me) {
        subscribeThread(me, uid);
        void get().markThreadRead(uid);
      } else {
        threadUnsub?.();
        threadUnsub = null;
      }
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
        const key = dmChatKey(useChatUidRef.current, peerUid);
        const snap = await getDocs(
          query(
            collection(db, 'directMessages'),
            where('pairKey', '==', key),
            orderBy('at', 'desc'),
            startAfter(cursor),
            limit(CHAT_PAGE_SIZE)
          )
        );
        const olderPage = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DirectMessage)
        );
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
        const batch = writeBatch(db);
        batch.set(doc(collection(db, 'directMessages')), {
          participantUids: [me, peerUid].sort(),
          pairKey: key,
          senderUid: me,
          text: clean,
          at: now,
          readBy: [me],
        });
        /** One atomic commit: message + preview (peer unread +1, mine reset). */
        batch.set(
          doc(db, 'dmThreads', key),
          {
            pairKey: key,
            participantUids: [me, peerUid].sort(),
            lastText: clean,
            lastAt: now,
            lastSenderUid: me,
            unread: { ...(meta?.unread ?? {}), [peerUid]: (meta?.unread[peerUid] ?? 0) + 1, [me]: 0 },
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
      const me = useChatUidRef.current;
      const clean = text.trim();
      if (!db || !clean) return;
      try {
        await updateDoc(doc(db, 'directMessages', id), {
          text: clean,
          editedAt: new Date().toISOString(),
        });
        /** Keep the preview snippet truthful when the newest message changes. */
        const { messages, peerUid } = get();
        const last = messages[messages.length - 1];
        if (last?.id === id && peerUid) {
          await setDoc(
            doc(db, 'dmThreads', dmChatKey(me, peerUid)),
            { lastText: clean, lastAt: last.at },
            { merge: true }
          );
        }
      } catch {
        /* offline edit — the snapshot will converge on reconnect */
      }
    },

    deleteMessage: async (id) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'directMessages', id));
        /** The preview must not quote a deleted message — fall back to the
         * newest remaining one (or an empty snippet when nothing is left). */
        const { messages, peerUid } = get();
        const rest = messages.filter((m) => m.id !== id);
        const last = rest[rest.length - 1];
        if (messages.some((m) => m.id === id) && peerUid) {
          await setDoc(
            doc(db, 'dmThreads', dmChatKey(me, peerUid)),
            last
              ? { lastText: last.text, lastAt: last.at, lastSenderUid: last.senderUid }
              : { lastText: '', lastAt: new Date(0).toISOString(), lastSenderUid: me },
            { merge: true }
          );
        }
      } catch {
        /* best-effort */
      }
    },

    markThreadRead: async (peerUid) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      const key = dmChatKey(me, peerUid);
      const unseen = get().messages.filter(
        (m) => dmPeerUid(m, me) === peerUid && m.senderUid !== me && !m.readBy.includes(me)
      );
      await Promise.all([
        ...unseen.map((m) =>
          updateDoc(doc(db, 'directMessages', m.id), { readBy: arrayUnion(me) }).catch(() => {})
        ),
        setDoc(doc(db, 'dmThreads', key), { unread: { [me]: 0 } }, { merge: true }).catch(() => {}),
      ]);
    },

    setTyping: (chatKey, memberUids) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      /** Ephemeral presence only makes sense on a live connection — skip the
       * write when Firestore is unreachable/blocked instead of queueing retries. */
      if (!get().available) return;
      const now = new Date();
      void setDoc(
        doc(db, 'chatTyping', `${chatKey}_${me}`),
        {
          chatKey,
          uid: me,
          at: now.toISOString(),
          memberUids,
          /** Server-side expiry (needs a TTL policy on `expireAt` in the console). */
          expireAt: new Date(now.getTime() + TYPING_TTL_SECONDS * 1000).toISOString(),
        },
        { merge: true }
      ).catch(() => {});
    },

    clearTyping: (chatKey) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      void deleteDoc(doc(db, 'chatTyping', `${chatKey}_${me}`)).catch(() => {});
    },

    clearIncoming: () => set({ incoming: null }),
  };
});

/** Holds the current user's uid without importing the auth store (avoids cycles). */
export const useChatUidRef = { current: '' };
