import { useMemo } from 'react';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { renderMarkdown } from '@/modules/notes/markdown';
import { localeFor } from '@/lib/formatDateTime';
import { localizedArticle, isStoreArticle, tagColor } from '../utils';
import { CARD_CLASS } from '../types';
import type { ArticleViewProps } from '../types';

// #region Component

export const ArticleView: React.FC<ArticleViewProps> = ({
  article,
  isAdmin,
  onEdit,
  onDelete,
  onBack,
}) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const text = localizedArticle(article, language);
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

      <Card className={CARD_CLASS}>
        <CardContent className="p-6 md:p-8">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {article.tags.map((tag) => (
              <Badge key={tag} className={tagColor(tag)}>
                {tag}
              </Badge>
            ))}
            <span className="text-[11px] text-magy-muted ml-auto">
              {article.authorName && `✍️ ${article.authorName} · `}
              {new Date(article.createdAt).toLocaleDateString(localeFor(language))}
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
                  onClick={() => onDelete(article.id)}
                  className="text-magy-error-text hover:text-magy-error-text"
                >
                  <Trash2Icon className="size-3.5" />
                  {t('blog.deleteArticle')}
                </Button>
              </>
            )}
          </div>
          <h2 className="text-2xl font-heading text-magy-lime-text leading-snug mb-3">
            {text.title}
          </h2>
          <p className="text-sm text-magy-muted mb-6 pb-6 border-b border-magy-border/60">
            {text.summary}
          </p>
          <div
            className="blog-markdown text-sm text-magy-text leading-relaxed"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

// #endregion
