import React, { useState } from 'react';
import { useBlogStore, type BlogArticleDoc } from '../store/useBlogStore';
import { BLOG_LANGUAGES } from '../articles';
import { useT } from '@/i18n/useI18nStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PenLineIcon } from 'lucide-react';

interface ArticleEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing article for editing; undefined when creating a new one. */
  article?: BlogArticleDoc;
}

/** Empty text map for every supported language. */
const emptyTexts = (): Record<string, string> =>
  Object.fromEntries(BLOG_LANGUAGES.map((code) => [code, '']));

/** Admin editor: creates or updates a localized article (one language at a time). */
export const ArticleEditorModal: React.FC<ArticleEditorModalProps> = ({ open, onOpenChange, article }) => {
  const t = useT();
  const publishing = useBlogStore((state) => state.publishing);
  const publishArticle = useBlogStore((state) => state.publishArticle);
  const updateArticle = useBlogStore((state) => state.updateArticle);

  const editing = !!article;
  const [language, setLanguage] = useState<string>(BLOG_LANGUAGES[0]);
  const [title, setTitle] = useState<Record<string, string>>(() =>
    article ? { ...article.title } : emptyTexts()
  );
  const [summary, setSummary] = useState<Record<string, string>>(() =>
    article ? { ...article.summary } : emptyTexts()
  );
  const [contentMd, setContentMd] = useState<Record<string, string>>(() =>
    article ? { ...article.contentMd } : emptyTexts()
  );
  const [tags, setTags] = useState(article ? article.tags.join(', ') : '');

  /** The parent remounts this modal (key changes with article id) so state resets on open. */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      title,
      summary,
      contentMd,
      tags: tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    const ok = editing && article ? await updateArticle(article.id, input) : await publishArticle(input);
    if (ok) onOpenChange(false);
  };

  const hasTitle = BLOG_LANGUAGES.some((code) => (title[code] ?? '').trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text flex items-center gap-2">
            <PenLineIcon className="size-5 text-magy-lime-primary" />
            {t(editing ? 'blog.editor.editTitle' : 'blog.editor.titleModal')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.language')}</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                {BLOG_LANGUAGES.map((code) => (
                  <option key={code} value={code}>
                    {t(`blog.editor.${code}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.tags')}</label>
              <Input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder={t('blog.editor.tagsPlaceholder')}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
          </div>

          {/* Fields of the selected language only */}
          <div className="rounded-lg border border-magy-border bg-magy-surface-2/40 p-3 flex flex-col gap-3">
            <p className="text-xs font-bold text-magy-violet-text uppercase">
              {t(`blog.editor.${language}`)}
            </p>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.title')}</label>
              <Input
                value={title[language] ?? ''}
                onChange={(e) => setTitle((prev) => ({ ...prev, [language]: e.target.value }))}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.summary')}</label>
              <Input
                value={summary[language] ?? ''}
                onChange={(e) => setSummary((prev) => ({ ...prev, [language]: e.target.value }))}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.content')}</label>
              <textarea
                value={contentMd[language] ?? ''}
                onChange={(e) => setContentMd((prev) => ({ ...prev, [language]: e.target.value }))}
                rows={10}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text resize-y font-mono focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={publishing || !hasTitle}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {publishing ? '…' : t(editing ? 'blog.editor.save' : 'blog.editor.publish')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
