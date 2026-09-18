// #region Types

export type BlogLanguage = (typeof BLOG_LANGUAGES)[number];

export type LocalizedText = Record<string, string>;

export interface BlogArticle {
  id: string;
  slug?: string;
  tags: string[];
  createdAt: string;
  title: LocalizedText;
  summary: LocalizedText;
  contentMd: LocalizedText;
  authorName?: string;
}

export interface BlogArticleDoc extends BlogArticle {
  authorUid: string;
  authorName: string;
  authorEmail: string;
  updatedAt: string;
}

export interface ArticleInput {
  title: LocalizedText;
  summary: LocalizedText;
  contentMd: LocalizedText;
  tags: string[];
}

export interface LocalizedArticle {
  title: string;
  summary: string;
  contentMd: string;
}

export interface BlogState {
  available: boolean;
  ready: boolean;
  isAdmin: boolean;
  articles: BlogArticleDoc[];
  publishing: boolean;
  init: (user: { uid: string; email: string; displayName?: string }) => void;
  reset: () => void;
  publishArticle: (input: ArticleInput) => Promise<boolean>;
  updateArticle: (id: string, input: ArticleInput) => Promise<boolean>;
  deleteArticle: (id: string) => Promise<void>;
}

// #endregion

// #region Props

export interface ArticleCardProps {
  article: BlogArticle;
  onOpen: () => void;
}

export interface ArticleViewProps {
  article: BlogArticle;
  isAdmin: boolean;
  onEdit: (article: BlogArticle) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

export interface ArticleEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  article?: BlogArticleDoc;
}

export interface TagFilterProps {
  tags: string[];
  active: string | null;
  onChange: (tag: string | null) => void;
}

// #endregion

// #region Constants

export const BLOG_LANGUAGES = ['uk', 'en'] as const;

export const FALLBACK_LANGUAGE = 'uk';

export const FALLBACK_AUTHOR_NAME = 'Admin';

export const BLOG_COLLECTION = 'blogArticles';

export const ADMINS_COLLECTION = 'admins';

export const BLOG_TIMEOUT_MS = 6000;

export const TAG_COLORS = [
  'bg-magy-violet-primary/15 text-magy-violet-text border-magy-violet-primary/40',
  'bg-magy-teal-primary/15 text-magy-teal-text border-magy-teal-primary/40',
  'bg-magy-lime-primary/15 text-magy-lime-text border-magy-lime-primary/40',
];

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';

export const CARD_INTERACTIVE_CLASS =
  'bg-magy-surface border-magy-border text-magy-text cursor-pointer hover:border-magy-lime-primary/60 transition-colors';

export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';

export const SELECT_CLASS =
  'w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text';

export const CHIP_ACTIVE_CLASS =
  'bg-magy-lime-primary! text-magy-dark-bg! border-transparent font-bold';

export const CHIP_IDLE_CLASS =
  'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text';

export const EDITOR_ROWS = 10;

// #endregion
