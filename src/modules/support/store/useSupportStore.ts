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
  arrayUnion,
  arrayRemove,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { t } from '@/utils/i18n';
import { createUidRef, createEmailRef, createNameRef } from '@/utils/storeRef';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import {
  FALLBACK_AUTHOR_NAME,
  FIRESTORE_TIMEOUT_MS,
  SUGGESTIONS_COLLECTION,
  SuggestionStatus,
  SuggestionType,
} from '../types';
import type {
  Suggestion,
  SuggestionComment,
  SupportState,
  SupportUser,
} from '../types';

export type { Suggestion, SuggestionComment, SuggestionStatus, SuggestionType } from '../types';
export { SUGGESTION_STATUSES, SUGGESTION_TYPES } from '../types';

// #region Internal helpers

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

const authorName = (): string =>
  useSupportNameRef.current ||
  useSupportEmailRef.current.split('@')[0] ||
  FALLBACK_AUTHOR_NAME;

const runWrite = async (
  action: () => Promise<unknown>,
  successKey: string
): Promise<boolean> => {
  try {
    await withTimeout(action(), FIRESTORE_TIMEOUT_MS);
    toast.success(t(successKey));
    return true;
  } catch {
    toast.error(t('support.error'));
    return false;
  }
};

const toSuggestion = (id: string, data: Record<string, unknown>): Suggestion => ({
  id,
  userId: (data.userId as string) ?? '',
  authorName: (data.authorName as string) ?? '',
  authorEmail: (data.authorEmail as string) ?? '',
  module: (data.module as string) ?? '',
  type: (data.type as SuggestionType) ?? SuggestionType.Idea,
  title: (data.title as string) ?? '',
  description: (data.description as string) ?? '',
  status: (data.status as SuggestionStatus) ?? SuggestionStatus.New,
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

// #endregion

// #region Store

export const useSupportStore = create<SupportState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (user: SupportUser) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    const isAdmin = SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase());
    set({ isAdmin });

    unsubscribers.push(
      onSnapshot(
        isAdmin
          ? collection(db, SUGGESTIONS_COLLECTION)
          : query(collection(db, SUGGESTIONS_COLLECTION), where('userId', '==', user.uid)),
        (snap) => {
          const items = snap.docs
            .map((d) => toSuggestion(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          set({ suggestions: items, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      )
    );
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
      if (!db || !me) return false;
      const title = input.title.trim();
      const description = input.description.trim();
      if (!title) {
        toast.error(t('support.errorTitle'));
        return false;
      }
      set({ submitting: true });
      const now = new Date().toISOString();
      const ok = await runWrite(
        () =>
          addDoc(collection(db, SUGGESTIONS_COLLECTION), {
            userId: me,
            authorName: authorName(),
            authorEmail: useSupportEmailRef.current,
            module: input.module,
            type: input.type,
            title,
            description,
            status: SuggestionStatus.New,
            createdAt: now,
            updatedAt: now,
          }),
        'toast.suggestionSent'
      );
      set({ submitting: false });
      return ok;
    },

    setStatus: async (id, status) => {
      const db = getFirestoreDb();
      if (!db) return;
      await runWrite(
        () =>
          updateDoc(doc(db, SUGGESTIONS_COLLECTION, id), {
            status,
            updatedAt: new Date().toISOString(),
          }),
        'toast.statusUpdated'
      );
    },

    deleteSuggestion: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      await runWrite(
        () => deleteDoc(doc(db, SUGGESTIONS_COLLECTION, id)),
        'toast.suggestionDeleted'
      );
    },

    addComment: async (id, text) => {
      const db = getFirestoreDb();
      const me = useSupportUidRef.current;
      const trimmed = text.trim();
      if (!db || !me || !trimmed) return false;
      const comment: SuggestionComment = {
        id: crypto.randomUUID(),
        userId: me,
        authorName: authorName(),
        authorEmail: useSupportEmailRef.current,
        text: trimmed,
        at: new Date().toISOString(),
      };
      return runWrite(
        () =>
          updateDoc(doc(db, SUGGESTIONS_COLLECTION, id), { comments: arrayUnion(comment) }),
        'toast.commentAdded'
      );
    },

    deleteComment: async (id, commentId) => {
      const db = getFirestoreDb();
      if (!db) return;
      const comment = get()
        .suggestions.find((s) => s.id === id)
        ?.comments?.find((c) => c.id === commentId);
      if (!comment) return;
      await runWrite(
        () =>
          updateDoc(doc(db, SUGGESTIONS_COLLECTION, id), { comments: arrayRemove(comment) }),
        'toast.commentDeleted'
      );
    },
  };
});

// #endregion

// #region Public API

export const useSupportUidRef = createUidRef();
export const useSupportEmailRef = createEmailRef();
export const useSupportNameRef = createNameRef();

// #endregion
