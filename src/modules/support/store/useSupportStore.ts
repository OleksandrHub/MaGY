import { create } from 'zustand';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  getDocs,
  limit,
  arrayUnion,
  arrayRemove,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';

/** Suggestion lifecycle (NEW → REVIEWED → PLANNED → DONE / DECLINED). */
export type SuggestionStatus = 'NEW' | 'REVIEWED' | 'PLANNED' | 'DONE' | 'DECLINED';

/** What kind of feedback the user is submitting. */
export type SuggestionType = 'IDEA' | 'BUG' | 'IMPROVEMENT';

/** One comment on a suggestion (stored inline in the suggestion document). */
export interface SuggestionComment {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  text: string;
  at: string;
}

/** A feedback/suggestion item stored in Firestore `suggestions`. */
export interface Suggestion {
  id: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  /** Module this suggestion targets (module key, or empty for no module). */
  module: string;
  type: SuggestionType;
  title: string;
  description: string;
  status: SuggestionStatus;
  createdAt: string;
  updatedAt: string;
  /** Clarification thread — both the author and admins can comment. */
  comments?: SuggestionComment[];
}

/** All valid statuses in display order. */
export const SUGGESTION_STATUSES: SuggestionStatus[] = ['NEW', 'REVIEWED', 'PLANNED', 'DONE', 'DECLINED'];

/** All valid feedback types. */
export const SUGGESTION_TYPES: SuggestionType[] = ['IDEA', 'BUG', 'IMPROVEMENT'];

/** Emails that always act as super admins (from VITE_ADMIN_EMAILS). */
const SUPER_ADMIN_EMAILS: string[] = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);

interface SupportState {
  /** False when Firestore is unreachable/unconfigured — module shows a hint. */
  available: boolean;
  ready: boolean;
  /** True when the signed-in user is a super admin (sees all suggestions). */
  isAdmin: boolean;
  /** My own suggestions (or all of them when admin). */
  suggestions: Suggestion[];
  submitting: boolean;
  init: (user: { uid: string; email: string; displayName?: string }) => void;
  reset: () => void;
  submitSuggestion: (input: {
    module: string;
    type: SuggestionType;
    title: string;
    description: string;
  }) => Promise<boolean>;
  /** Admin action: move a suggestion to the next status. */
  setStatus: (id: string, status: SuggestionStatus) => Promise<void>;
  /** Owner or admin can remove a suggestion. */
  deleteSuggestion: (id: string) => Promise<void>;
  /** Author or admin appends a clarification comment to a suggestion. */
  addComment: (id: string, text: string) => Promise<boolean>;
  /** Author or admin removes a comment from a suggestion. */
  deleteComment: (id: string, commentId: string) => Promise<void>;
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

/** Probes whether Firestore actually responds (reads a collection allowed by rules). */
const probeFirestore = async (db: Firestore): Promise<boolean> => {
  try {
    await withTimeout(getDocs(query(collection(db, 'users'), limit(1))), 5000);
    return true;
  } catch {
    return false;
  }
};

const toSuggestion = (id: string, data: Record<string, unknown>): Suggestion => ({
  id,
  userId: (data.userId as string) ?? '',
  authorName: (data.authorName as string) ?? '',
  authorEmail: (data.authorEmail as string) ?? '',
  module: (data.module as string) ?? '',
  type: (data.type as SuggestionType) ?? 'IDEA',
  title: (data.title as string) ?? '',
  description: (data.description as string) ?? '',
  status: (data.status as SuggestionStatus) ?? 'NEW',
  createdAt: (data.createdAt as string) ?? '',
  updatedAt: (data.updatedAt as string) ?? '',
  comments: Array.isArray(data.comments)
    ? (data.comments as SuggestionComment[]).map((c) => ({
        id: String(c.id ?? ''),
        userId: String(c.userId ?? ''),
        authorName: String(c.authorName ?? ''),
        authorEmail: String(c.authorEmail ?? ''),
        text: String(c.text ?? ''),
        at: String(c.at ?? ''),
      }))
    : [],
});

export const useSupportStore = create<SupportState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (user: { uid: string; email: string }) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    const isAdmin = SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase());
    set({ isAdmin });

    /** My suggestions; admins additionally subscribe to the whole collection. */
    unsubscribers.push(
      onSnapshot(
        isAdmin
          ? collection(db, 'suggestions')
          : query(collection(db, 'suggestions'), where('userId', '==', user.uid)),
        (snap) => {
          const items = snap.docs
            .map((d) => toSuggestion(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          set({ suggestions: items });
        },
        () => set({ available: false })
      )
    );
    set({ available: true, ready: true });
  };

  return {
    available: false,
    ready: false,
    isAdmin: false,
    suggestions: [],
    submitting: false,

    init: (user) => {
      get().reset();
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      subscribe(user);
      void probeFirestore(db).then((ok) => set({ available: ok }));
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set({
        available: false,
        ready: false,
        isAdmin: false,
        suggestions: [],
        submitting: false,
      });
    },

    submitSuggestion: async (input) => {
      const db = getFirestoreDb();
      const me = useSupportUidRef.current;
      const email = useSupportEmailRef.current;
      const name = useSupportNameRef.current;
      if (!db || !me) return false;
      const title = input.title.trim();
      const description = input.description.trim();
      if (!title) {
        toast.error(t()('support.errorTitle'));
        return false;
      }
      set({ submitting: true });
      const now = new Date().toISOString();
      try {
        await withTimeout(
          addDoc(collection(db, 'suggestions'), {
            userId: me,
            authorName: name || email.split('@')[0] || 'User',
            authorEmail: email,
            module: input.module,
            type: input.type,
            title,
            description,
            status: 'NEW',
            createdAt: now,
            updatedAt: now,
          }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.suggestionSent'));
        return true;
      } catch {
        toast.error(t()('support.error'));
        return false;
      } finally {
        set({ submitting: false });
      }
    },

    setStatus: async (id, status) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await withTimeout(
          updateDoc(doc(db, 'suggestions', id), { status, updatedAt: new Date().toISOString() }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.statusUpdated'));
      } catch {
        toast.error(t()('support.error'));
      }
    },

    deleteSuggestion: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await deleteDoc(doc(db, 'suggestions', id));
        toast.success(t()('toast.suggestionDeleted'));
      } catch {
        toast.error(t()('support.error'));
      }
    },

    addComment: async (id, text) => {
      const db = getFirestoreDb();
      const me = useSupportUidRef.current;
      const email = useSupportEmailRef.current;
      const name = useSupportNameRef.current;
      const trimmed = text.trim();
      if (!db || !me || !trimmed) return false;
      const comment: SuggestionComment = {
        id: crypto.randomUUID(),
        userId: me,
        authorName: name || email.split('@')[0] || 'User',
        authorEmail: email,
        text: trimmed,
        at: new Date().toISOString(),
      };
      try {
        await withTimeout(
          updateDoc(doc(db, 'suggestions', id), { comments: arrayUnion(comment) }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.commentAdded'));
        return true;
      } catch {
        toast.error(t()('support.error'));
        return false;
      }
    },

    deleteComment: async (id, commentId) => {
      const db = getFirestoreDb();
      if (!db) return;
      const comment = get()
        .suggestions.find((s) => s.id === id)
        ?.comments?.find((c) => c.id === commentId);
      if (!comment) return;
      try {
        await withTimeout(
          updateDoc(doc(db, 'suggestions', id), { comments: arrayRemove(comment) }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.commentDeleted'));
      } catch {
        toast.error(t()('support.error'));
      }
    },
  };
});

/** Current user refs for Firestore writes without importing the auth store. */
export const useSupportUidRef = { current: '' };
export const useSupportEmailRef = { current: '' };
export const useSupportNameRef = { current: '' };
