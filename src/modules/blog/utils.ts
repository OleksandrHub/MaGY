import { FALLBACK_LANGUAGE, TAG_COLORS } from './types';
import type { BlogArticle, BlogArticleDoc, LocalizedArticle, LocalizedText } from './types';

// #region Internal helpers

const pick = (text: LocalizedText, language: string): string =>
  text[language] ?? text[FALLBACK_LANGUAGE] ?? Object.values(text)[0] ?? '';

const hashCode = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

// #endregion

// #region Public API

export const tagColor = (tag: string): string => TAG_COLORS[hashCode(tag) % TAG_COLORS.length];

export const localizedArticle = (article: BlogArticle, language: string): LocalizedArticle => ({
  title: pick(article.title, language),
  summary: pick(article.summary, language),
  contentMd: pick(article.contentMd, language),
});

export const isStoreArticle = (article: BlogArticle): boolean =>
  !!(article as BlogArticleDoc).authorUid;

export const collectTags = (articles: BlogArticle[]): string[] => {
  const seen = new Set<string>();
  articles.forEach((article) => article.tags.forEach((tag) => seen.add(tag)));
  return [...seen];
};

export const sortByCreatedDesc = <T extends { createdAt?: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

// #endregion
