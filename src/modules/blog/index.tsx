import { useMemo, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { ARTICLES } from './articles';
import { useBlogStore } from './store/useBlogStore';
import { ArticleEditorModal } from './components/ArticleEditorModal';
import { ArticleCard, FeaturedCard } from './components/ArticleCards';
import { ArticleView } from './components/ArticleView';
import { TagFilter } from './components/TagFilter';
import { collectTags, sortByCreatedDesc } from './utils';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { PenLineIcon } from 'lucide-react';
import { CARD_CLASS } from './types';
import type { BlogArticle, BlogArticleDoc } from './types';
import { usePersistedState } from '@/hooks/usePersistedState';

// #region Component

export const BlogModule: React.FC = () => {
  const t = useT();
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const storeArticles = useBlogStore((state) => state.articles);
  const isAdmin = useBlogStore((state) => state.isAdmin);
  const deleteArticle = useBlogStore((state) => state.deleteArticle);

  const [tipDismissed, setTipDismissed] = useState(false);
  const [openArticleId, setOpenArticleId] = usePersistedState<string | null>('blog.article', null);
  const [tagFilter, setTagFilter] = usePersistedState<string | null>('blog.tag', null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<BlogArticleDoc | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const allArticles = useMemo(
    () => sortByCreatedDesc<BlogArticle>([...storeArticles, ...ARTICLES]),
    [storeArticles]
  );

  const openArticle = allArticles.find((article) => article.id === openArticleId) ?? null;

  const allTags = useMemo(() => collectTags(allArticles), [allArticles]);

  const visibleArticles = useMemo(
    () =>
      tagFilter ? allArticles.filter((article) => article.tags.includes(tagFilter)) : allArticles,
    [allArticles, tagFilter]
  );

  const [featured, ...rest] = visibleArticles;

  const handleEdit = (article: BlogArticle) => {
    setEditingArticle(article as BlogArticleDoc);
    setEditorOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!confirmingId) return;
    await deleteArticle(confirmingId);
    setConfirmingId(null);
    setOpenArticleId(null);
  };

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
        <GuidedTip messageKey="blog.tip" onDismiss={() => setTipDismissed(true)} />
      )}

      {openArticle ? (
        <ArticleView
          article={openArticle}
          isAdmin={isAdmin}
          onEdit={handleEdit}
          onDelete={setConfirmingId}
          onBack={() => setOpenArticleId(null)}
        />
      ) : (
        <>
          <TagFilter tags={allTags} active={tagFilter} onChange={setTagFilter} />

          {visibleArticles.length === 0 ? (
            <Card className={CARD_CLASS}>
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

      <Dialog open={confirmingId !== null} onOpenChange={(open) => !open && setConfirmingId(null)}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-heading text-magy-error-text">
              {t('blog.deleteArticle')}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted">{t('blog.deleteConfirm')}</p>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmingId(null)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmDelete()}
              className="bg-magy-error! text-magy-dark-bg! font-bold"
            >
              {t('blog.deleteArticle')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// #endregion
