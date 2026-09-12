import { create } from 'zustand';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import type { BlogArticle } from '../articles';

/** Admin-authored article: a BlogArticle plus authorship metadata. */
export interface BlogArticleDoc extends BlogArticle {
  authorUid: string;
  authorName: string;
  authorEmail: string;
  updatedAt: string;
}

interface BlogState {
  /** False when Firestore is unreachable/unconfigured — module still shows static guides. */
  available: boolean;
  ready: boolean;
  /** True when the signed-in user is a super admin (can write/delete articles). */
  isAdmin: boolean;
  /** Admin-authored articles from Firestore (static ARTICLES are merged in the UI). */
  articles: BlogArticleDoc[];
  publishing: boolean;
  init: (user: { uid: string; email: string; displayName?: string }) => void;
  reset: () => void;
  /** Admin action: publish a new article (localized text keyed by language code). */
  publishArticle: (input: {
    title: Record<string, string>;
    summary: Record<string, string>;
    contentMd: Record<string, string>;
    tags: string[];
  }) => Promise<boolean>;
  /** Admin action: update an existing article. */
  updateArticle: (id: string, input: {
    title: Record<string, string>;
    summary: Record<string, string>;
    contentMd: Record<string, string>;
    tags: string[];
  }) => Promise<boolean>;
  /** Admin action: remove an article. */
  deleteArticle: (id: string) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

/** How long a Firestore write is allowed to run before giving up (ms). */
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

/** Coerces a stored object into a language-code → string map (all keys kept). */
const asTextMap = (value: unknown): Record<string, string> => {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, val]) => [key, String(val ?? '')])
  );
};

const toArticle = (id: string, data: Record<string, unknown>): BlogArticleDoc => ({
  id,
  authorUid: (data.authorUid as string) ?? '',
  authorName: (data.authorName as string) ?? '',
  authorEmail: (data.authorEmail as string) ?? '',
  updatedAt: (data.updatedAt as string) ?? '',
  createdAt: (data.createdAt as string) ?? '',
  tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
  title: asTextMap(data.title),
  summary: asTextMap(data.summary),
  contentMd: asTextMap(data.contentMd),
});

export const useBlogStore = create<BlogState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (user: { uid: string; email: string }) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    const isSuper = SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase());
    set({ isAdmin: isSuper });
    unsubscribers.push(
      /** Admins promoted via the admin portal (admins/{uid}) can write too —
       * previously only super-admin emails saw the editor at all. */
      onSnapshot(
        doc(db, 'admins', user.uid),
        (snap) => set({ isAdmin: snap.exists() || isSuper }),
        () => {}
      ),
      onSnapshot(
        query(collection(db, 'blogArticles')),
        (snap) => {
          const articles = snap.docs
            .map((d) => toArticle(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          set({ articles, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      )
    );
  };

  return {
    available: false,
    ready: false,
    isAdmin: false,
    articles: [],
    publishing: false,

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
      set({ available: false, ready: false, isAdmin: false, articles: [], publishing: false });
    },

    publishArticle: async (input) => {
      const db = getFirestoreDb();
      const me = useBlogUidRef.current;
      const email = useBlogEmailRef.current;
      const name = useBlogNameRef.current;
      if (!db || !me) return false;
      const hasTitle = Object.values(input.title).some((value) => value.trim());
      if (!hasTitle) {
        toast.error(t()('blog.editor.titleRequired'));
        return false;
      }
      set({ publishing: true });
      const now = new Date().toISOString();
      try {
        await withTimeout(
          addDoc(collection(db, 'blogArticles'), {
            authorUid: me,
            authorName: name || email.split('@')[0] || 'Admin',
            authorEmail: email,
            tags: input.tags,
            createdAt: now,
            updatedAt: now,
            title: input.title,
            summary: input.summary,
            contentMd: input.contentMd,
          }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.articlePublished'));
        return true;
      } catch {
        toast.error(t()('blog.error'));
        return false;
      } finally {
        set({ publishing: false });
      }
    },

    updateArticle: async (id, input) => {
      const db = getFirestoreDb();
      if (!db) return false;
      const titleUk = input.title.uk?.trim() ?? '';
      const titleEn = input.title.en?.trim() ?? '';
      if (!titleUk && !titleEn) {
        toast.error(t()('blog.editor.titleRequired'));
        return false;
      }
      set({ publishing: true });
      try {
        await withTimeout(
          updateDoc(doc(db, 'blogArticles', id), {
            title: input.title,
            summary: input.summary,
            contentMd: input.contentMd,
            tags: input.tags,
            updatedAt: new Date().toISOString(),
          }),
          TIMEOUT_MS
        );
        toast.success(t()('toast.articleUpdated'));
        return true;
      } catch {
        toast.error(t()('blog.error'));
        return false;
      } finally {
        set({ publishing: false });
      }
    },

    deleteArticle: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      try {
        await withTimeout(deleteDoc(doc(db, 'blogArticles', id)), TIMEOUT_MS);
        toast.success(t()('toast.articleDeleted'));
      } catch {
        toast.error(t()('blog.error'));
      }
    },
  };
});

/** Current user refs for Firestore writes without importing the auth store. */
export const useBlogUidRef = { current: '' };
export const useBlogEmailRef = { current: '' };
export const useBlogNameRef = { current: '' };
