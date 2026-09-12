import React, { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useI18nStore } from '@/i18n/useI18nStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { ARTICLES, type BlogArticle } from './articles';
import { useBlogStore, type BlogArticleDoc } from './store/useBlogStore';
import { ArticleEditorModal } from './components/ArticleEditorModal';
import { renderMarkdown } from '@/modules/notes/markdown';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpenIcon, ArrowLeftIcon, CalendarDaysIcon, PenLineIcon, PencilIcon, Trash2Icon } from 'lucide-react';

const ACCENT_PER_TAG: Record<string, string> = {};

/**
 * Tag chip colors cycle through the brand palette so the filter bar and card
 * badges stay colorful regardless of which language the tag is in.
 */
const TAG_COLORS = [
  'bg-magy-violet-primary/15 text-magy-violet-text border-magy-violet-primary/40',
  'bg-magy-teal-primary/15 text-magy-teal-text border-magy-teal-primary/40',
  'bg-magy-lime-primary/15 text-magy-lime-text border-magy-lime-primary/40',
];

const tagColor = (tag: string): string => {
  if (!ACCENT_PER_TAG[tag]) {
    ACCENT_PER_TAG[tag] = TAG_COLORS[Object.keys(ACCENT_PER_TAG).length % TAG_COLORS.length];
  }
  return ACCENT_PER_TAG[tag];
};

/** True when the article comes from Firestore (admin-authored) and can be deleted. */
const isStoreArticle = (article: BlogArticle): boolean => !!(article as BlogArticleDoc).authorUid;

/** Picks the localized fields of an article for the current app language,
 * falling back to Ukrainian, then to whatever language exists. */
const localized = (article: BlogArticle, language: string) => ({
  title: article.title[language] ?? article.title.uk ?? Object.values(article.title)[0] ?? '',
  summary: article.summary[language] ?? article.summary.uk ?? Object.values(article.summary)[0] ?? '',
  contentMd: article.contentMd[language] ?? article.contentMd.uk ?? Object.values(article.contentMd)[0] ?? '',
});

/** Banner card for the featured article — spans the full row in the grid. */
const FeaturedCard: React.FC<{ article: BlogArticle; onOpen: () => void }> = ({
  article,
  onOpen,
}) => {
  const language = useI18nStore((state) => state.language);
  const text = localized(article, language);
  return (
    <Card
      onClick={onOpen}
      className="bg-magy-surface border-magy-border text-magy-text cursor-pointer hover:border-magy-lime-primary/60 transition-colors"
    >
      <CardContent className="p-6 flex flex-col md:flex-row gap-4 items-start md:items-center">
        <div className="size-12 shrink-0 rounded-lg bg-magy-lime-primary/15 flex items-center justify-center">
          <BookOpenIcon className="size-6 text-magy-lime-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-magy-lime-text uppercase tracking-wide mb-1">
            {language === 'en' ? 'Featured guide' : 'Рекомендований гайд'}
          </p>
          <h3 className="text-lg font-heading text-magy-text leading-snug">{text.title}</h3>
          <p className="text-sm text-magy-muted mt-1 line-clamp-2">{text.summary}</p>
          {article.authorName && (
            <p className="text-[11px] text-magy-muted mt-1">✍️ {article.authorName}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge className={tagColor(article.tags[0] ?? '')}>{article.tags[0]}</Badge>
          <span className="text-magy-lime-text text-sm font-bold">→</span>
        </div>
      </CardContent>
    </Card>
  );
};

/** Regular card in the masonry grid — shows title, summary and tags. */
const ArticleCard: React.FC<{ article: BlogArticle; onOpen: () => void }> = ({ article, onOpen }) => {
  const language = useI18nStore((state) => state.language);
  const text = localized(article, language);
  return (
    <Card
      onClick={onOpen}
      className="bg-magy-surface border-magy-border text-magy-text cursor-pointer hover:border-magy-lime-primary/60 transition-colors"
    >
      <CardContent className="p-6 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          {article.tags.map((tag) => (
            <Badge key={tag} className={tagColor(tag)}>
              {tag}
            </Badge>
          ))}
        </div>
        <h3 className="text-base font-heading text-magy-text leading-snug">{text.title}</h3>
        <p className="text-xs text-magy-muted leading-relaxed">{text.summary}</p>
        <div className="flex items-center gap-1.5 text-[11px] text-magy-muted mt-auto pt-1 border-t border-magy-border/60">
          {article.authorName && (
            <span className="flex items-center gap-1 truncate">✍️ {article.authorName}</span>
          )}
          <CalendarDaysIcon className="size-3 shrink-0" />
          {new Date(article.createdAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA')}
          <span className="text-magy-teal-text font-bold ml-auto">Read →</span>
        </div>
      </CardContent>
    </Card>
  );
};

/** Full-screen reading view with the rendered Markdown article. */
const ArticleView: React.FC<{
  article: BlogArticle;
  isAdmin: boolean;
  onEdit: (article: BlogArticle) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}> = ({ article, isAdmin, onEdit, onDelete, onBack }) => {
  const language = useI18nStore((state) => state.language);
  const t = useT();
  const text = localized(article, language);
  const html = useMemo(() => renderMarkdown(text.contentMd), [text.contentMd]);

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-magy-violet-text hover:text-magy-lime-text cursor-pointer"
      >
        <ArrowLeftIcon size={14} />
        {t('blog.back')}
      </button>

      <Card className="bg-magy-surface border-magy-border text-magy-text">
        <CardContent className="p-6 md:p-8">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {article.tags.map((tag) => (
              <Badge key={tag} className={tagColor(tag)}>
                {tag}
              </Badge>
            ))}
            <span className="text-[11px] text-magy-muted ml-auto">
              {article.authorName && `✍️ ${article.authorName} · `}
              {new Date(article.createdAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA')}
            </span>
            {isAdmin && isStoreArticle(article) && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onEdit(article)}
                  className="text-magy-lime-text hover:text-magy-lime-text"
                >
                  <PencilIcon className="size-3.5" />
                  {t('blog.editArticle')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (confirm(t('blog.deleteConfirm'))) onDelete(article.id);
                  }}
                  className="text-magy-error-text hover:text-magy-error-text"
                >
                  <Trash2Icon className="size-3.5" />
                  {t('blog.deleteArticle')}
                </Button>
              </>
            )}
          </div>
          <h2 className="text-2xl font-heading text-magy-lime-text leading-snug mb-3">{text.title}</h2>
          <p className="text-sm text-magy-muted mb-6 pb-6 border-b border-magy-border/60">{text.summary}</p>
          <div
            className="blog-markdown text-sm text-magy-text leading-relaxed"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export const BlogModule: React.FC = () => {
  const t = useT();
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const storeArticles = useBlogStore((state) => state.articles);
  const isAdmin = useBlogStore((state) => state.isAdmin);
  const deleteArticle = useBlogStore((state) => state.deleteArticle);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<BlogArticleDoc | null>(null);

  /** Newest first: admin articles and built-in guides in one timeline. */
  const allArticles = useMemo(
    () =>
      [...storeArticles, ...ARTICLES].sort((a, b) =>
        (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
      ),
    [storeArticles]
  );

  const openArticle = allArticles.find((article) => article.id === openArticleId) ?? null;

  const allTags = useMemo(() => {
    const seen = new Set<string>();
    allArticles.forEach((article) => article.tags.forEach((tag) => seen.add(tag)));
    return Array.from(seen);
  }, [allArticles]);

  const visibleArticles = useMemo(
    () => (tagFilter ? allArticles.filter((article) => article.tags.includes(tagFilter)) : allArticles),
    [allArticles, tagFilter]
  );

  const [featured, ...rest] = visibleArticles;

  return (
    <div className="font-body">
      <div className="mb-6 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('blog.title')}</h2>
          <p className="text-xs text-magy-muted mt-1">{t('blog.subtitle')}</p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditingArticle(null);
              setEditorOpen(true);
            }}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <PenLineIcon className="size-4" />
            {t('blog.newArticle')}
          </Button>
        )}
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip
          messageKey="blog.tip"
          onDismiss={() => setTipDismissed(true)}
        />
      )}

      {openArticle ? (
        <ArticleView
          article={openArticle}
          isAdmin={isAdmin}
          onEdit={(article) => {
            setEditingArticle(article as BlogArticleDoc);
            setEditorOpen(true);
          }}
          onDelete={deleteArticle}
          onBack={() => setOpenArticleId(null)}
        />
      ) : (
        <>
          {/* Tag filter */}
          <div className="flex flex-wrap items-center gap-1.5 mb-6">
            <button
              type="button"
              onClick={() => setTagFilter(null)}
              className={`text-xs px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                tagFilter === null
                  ? 'bg-magy-lime-primary! text-magy-dark-bg! border-transparent font-bold'
                  : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
              }`}
            >
              {t('blog.all')}
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag === tagFilter ? null : tag)}
                className={`text-xs px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                  tag === tagFilter
                    ? 'bg-magy-lime-primary! text-magy-dark-bg! border-transparent font-bold'
                    : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {visibleArticles.length === 0 ? (
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardContent className="p-8 text-center">
                <p className="text-sm text-magy-muted">{t('blog.empty')}</p>
              </CardContent>
            </Card>
          ) : (
            <Masonry wide={[true]}>
              {featured && (
                <FeaturedCard article={featured} onOpen={() => setOpenArticleId(featured.id)} />
              )}
              {rest.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  onOpen={() => setOpenArticleId(article.id)}
                />
              ))}
            </Masonry>
          )}
        </>
      )}

      <ArticleEditorModal
        key={editorOpen ? (editingArticle?.id ?? 'new') : 'closed'}
        open={editorOpen}
        onOpenChange={setEditorOpen}
        article={editingArticle ?? undefined}
      />
    </div>
  );
};
