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
  arrayUnion,
  limit,
  writeBatch,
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
  /** Open thread page (newest PAGE first-loaded, chronological for render). */
  messages: DirectMessage[];
  /** True when the open thread may have older messages (last page was full). */
  hasMore: boolean;
  /** Every typing mark visible to me (filtered by chatKey + freshness in UI). */
  typingMarks: ChatTyping[];
  /** Currently open 1-on-1 peer (uid) or null. */
  peerUid: string | null;
  /** Floating dock visibility (global chat lives outside modules). */
  dockOpen: boolean;
  sending: boolean;
  loadingMore: boolean;
  init: (user: { uid: string }) => void;
  reset: () => void;
  selectPeer: (uid: string | null) => void;
  setDockOpen: (open: boolean) => void;
  /** Opens the dock on a thread (used by the 💬 buttons in Community). */
  openDock: (peerUid?: string | null) => void;
  /** Grows the open thread page by one more page (older messages). */
  loadMore: () => void;
  sendMessage: (peerUid: string, text: string) => Promise<boolean>;
  editMessage: (id: string, text: string) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  /** Marks the whole thread with a peer as read by me. */
  markThreadRead: (peerUid: string) => Promise<void>;
  /** Publishes my typing mark for a chat (throttled by the caller). */
  setTyping: (chatKey: string, memberUids: string[]) => void;
  clearTyping: (chatKey: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => {
  let globalUnsubs: Unsubscribe[] = [];
  let threadUnsub: Unsubscribe | null = null;
  let threadPageSize = CHAT_PAGE_SIZE;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  /** Best-effort presence heartbeat — never touches `available` (listeners own it). */
  const beat = () => {
    const db = getFirestoreDb();
    const me = useChatUidRef.current;
    if (!db || !me) return;
    updateDoc(doc(db, 'users', me), { onlineAt: new Date().toISOString() }).catch(() => {});
  };

  /** Live page of one thread (newest first on the wire, chronological in state).
   * `onSnapshot` keeps the UI in sync automatically — no polling needed. */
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
        limit(threadPageSize)
      ),
      (snap) => {
        const messages = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DirectMessage)
        );
        set({ messages, hasMore: snap.docs.length >= threadPageSize, loadingMore: false });
        /** Backfill the preview for threads started before previews existed. */
        const last = messages[messages.length - 1];
        if (last && !get().threads.some((th) => th.pairKey === key)) {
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

  /** One-shot re-subscribe of the open thread right after my own write
   * (send / edit / delete): the fresh page is re-read from the server
   * immediately, so the window updates even when the live stream stalls. */
  const refreshOpenThread = () => {
    const { peerUid } = get();
    const me = useChatUidRef.current;
    if (peerUid && me) subscribeThread(me, peerUid);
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
      threadPageSize = CHAT_PAGE_SIZE;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      set({
        available: false,
        ready: false,
        denied: false,
        threads: [],
        hasMore: false,
        typingMarks: [],
        peerUid: null,
        dockOpen: false,
        sending: false,
        loadingMore: false,
      });
    },

    selectPeer: (uid) => {
      threadPageSize = CHAT_PAGE_SIZE;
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

    loadMore: () => {
      const { peerUid, loadingMore } = get();
      const me = useChatUidRef.current;
      if (!peerUid || !me || loadingMore) return;
      threadPageSize += CHAT_PAGE_SIZE;
      set({ loadingMore: true });
      subscribeThread(me, peerUid);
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
        /** Re-read the open thread now — don't wait for the live push. */
        refreshOpenThread();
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
        /** Re-read the open thread now — don't wait for the live push. */
        refreshOpenThread();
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
        /** Re-read the open thread now — don't wait for the live push. */
        refreshOpenThread();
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
  };
});

/** Holds the current user's uid without importing the auth store (avoids cycles). */
export const useChatUidRef = { current: '' };