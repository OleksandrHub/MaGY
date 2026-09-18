import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpenIcon, CalendarDaysIcon } from 'lucide-react';
import { localeFor } from '@/lib/formatDateTime';
import { localizedArticle, tagColor } from '../utils';
import { CARD_INTERACTIVE_CLASS } from '../types';
import type { ArticleCardProps } from '../types';

// #region Components

export const FeaturedCard: React.FC<ArticleCardProps> = ({ article, onOpen }) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const text = localizedArticle(article, language);

  return (
    <Card onClick={onOpen} className={CARD_INTERACTIVE_CLASS}>
      <CardContent className="p-6 flex flex-col md:flex-row gap-4 items-start md:items-center">
        <div className="size-12 shrink-0 rounded-lg bg-magy-lime-primary/15 flex items-center justify-center">
          <BookOpenIcon className="size-6 text-magy-lime-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-magy-lime-text uppercase tracking-wide mb-1">
            {t('blog.featured')}
          </p>
          <h3 className="text-lg font-heading text-magy-text leading-snug">{text.title}</h3>
          <p className="text-sm text-magy-muted mt-1 line-clamp-2">{text.summary}</p>
          {article.authorName && (
            <p className="text-[11px] text-magy-muted mt-1">✍️ {article.authorName}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {article.tags[0] && <Badge className={tagColor(article.tags[0])}>{article.tags[0]}</Badge>}
          <span className="text-magy-lime-text text-sm font-bold">→</span>
        </div>
      </CardContent>
    </Card>
  );
};

export const ArticleCard: React.FC<ArticleCardProps> = ({ article, onOpen }) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const text = localizedArticle(article, language);

  return (
    <Card onClick={onOpen} className={CARD_INTERACTIVE_CLASS}>
      <CardContent className="p-6 flex flex-col gap-3">
        <div className="flex items-center gap-2 flex-wrap">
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
          {new Date(article.createdAt).toLocaleDateString(localeFor(language))}
          <span className="text-magy-teal-text font-bold ml-auto">{t('blog.read')}</span>
        </div>
      </CardContent>
    </Card>
  );
};

// #endregion
