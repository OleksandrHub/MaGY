import { create } from 'zustand';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import type { DirectMessage, ChatTyping } from '@/types';
import { CHAT_LIMIT, HEARTBEAT_MS } from '../constants';
import { dmChatKey, dmPeerUid, sortByAt } from '../utils';

interface ChatState {
  /** False when Firestore is unreachable/unconfigured. */
  available: boolean;
  ready: boolean;
  /** Every DM I participate in (flat, sorted oldest → newest). */
  messages: DirectMessage[];
  /** Every typing mark visible to me (filtered by chatKey + freshness in UI). */
  typingMarks: ChatTyping[];
  /** Currently open 1-on-1 peer (uid) or null. */
  peerUid: string | null;
  sending: boolean;
  init: (user: { uid: string }) => void;
  reset: () => void;
  selectPeer: (uid: string | null) => void;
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
  let unsubscribers: Unsubscribe[] = [];
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  /** Best-effort presence heartbeat — never touches `available` (listeners own it). */
  const beat = () => {
    const db = getFirestoreDb();
    const me = useChatUidRef.current;
    if (!db || !me) return;
    updateDoc(doc(db, 'users', me), { onlineAt: new Date().toISOString() }).catch(() => {});
  };

  const subscribe = (me: string) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    unsubscribers.push(
      /** All my DMs in one snapshot (no orderBy — avoids a composite index). */
      onSnapshot(
        query(collection(db, 'directMessages'), where('participantUids', 'array-contains', me), limit(CHAT_LIMIT)),
        (snap) => {
          const messages = sortByAt(
            snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DirectMessage)
          );
          set({ messages, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      ),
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
    messages: [],
    typingMarks: [],
    peerUid: null,
    sending: false,

    init: (user) => {
      get().reset();
      useChatUidRef.current = user?.uid ?? '';
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      subscribe(user.uid);
      beat();
      heartbeatTimer = setInterval(beat, HEARTBEAT_MS);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      set({ available: false, ready: false, messages: [], typingMarks: [], peerUid: null, sending: false });
    },

    selectPeer: (uid) => {
      set({ peerUid: uid });
      if (uid) void get().markThreadRead(uid);
    },

    sendMessage: async (peerUid, text) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      const clean = text.trim();
      if (!db || !me || !clean) return false;
      set({ sending: true });
      try {
        await addDoc(collection(db, 'directMessages'), {
          participantUids: [me, peerUid].sort(),
          senderUid: me,
          text: clean,
          at: new Date().toISOString(),
          readBy: [me],
        });
        get().clearTyping(dmChatKey(me, peerUid));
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
        await updateDoc(doc(db, 'directMessages', id), {
          text: clean,
          editedAt: new Date().toISOString(),
        });
      } catch {
        /* offline edit — the snapshot will converge on reconnect */
      }
    },

    deleteMessage: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'directMessages', id));
      } catch {
        /* best-effort */
      }
    },

    markThreadRead: async (peerUid) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      const unseen = get().messages.filter(
        (m) => dmPeerUid(m, me) === peerUid && m.senderUid !== me && !m.readBy.includes(me)
      );
      if (unseen.length === 0) return;
      await Promise.all(
        unseen.map((m) => updateDoc(doc(db, 'directMessages', m.id), { readBy: arrayUnion(me) }).catch(() => {}))
      );
    },

    setTyping: (chatKey, memberUids) => {
      const db = getFirestoreDb();
      const me = useChatUidRef.current;
      if (!db || !me) return;
      void setDoc(
        doc(db, 'chatTyping', `${chatKey}_${me}`),
        { chatKey, uid: me, at: new Date().toISOString(), memberUids },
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
