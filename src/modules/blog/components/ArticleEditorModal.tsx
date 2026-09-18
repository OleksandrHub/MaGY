import React, { useState } from 'react';
import { useBlogStore } from '../store/useBlogStore';
import { useT } from '@/i18n/useI18nStore';
import { BUSY_LABEL } from '@/utils/ui';
import { BLOG_LANGUAGES, EDITOR_ROWS, INPUT_CLASS, SELECT_CLASS } from '../types';
import type { ArticleEditorModalProps, LocalizedText } from '../types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PenLineIcon } from 'lucide-react';

// #region Internal helpers

const emptyTexts = (): LocalizedText =>
  Object.fromEntries(BLOG_LANGUAGES.map((code) => [code, '']));

// #endregion

// #region Component

export const ArticleEditorModal: React.FC<ArticleEditorModalProps> = ({ open, onOpenChange, article }) => {
  const t = useT();
  const publishing = useBlogStore((state) => state.publishing);
  const publishArticle = useBlogStore((state) => state.publishArticle);
  const updateArticle = useBlogStore((state) => state.updateArticle);

  const editing = !!article;
  const [language, setLanguage] = useState<string>(BLOG_LANGUAGES[0]);
  const [title, setTitle] = useState<LocalizedText>(() =>
    article ? { ...article.title } : emptyTexts()
  );
  const [summary, setSummary] = useState<LocalizedText>(() =>
    article ? { ...article.summary } : emptyTexts()
  );
  const [contentMd, setContentMd] = useState<LocalizedText>(() =>
    article ? { ...article.contentMd } : emptyTexts()
  );
  const [tags, setTags] = useState(article ? article.tags.join(', ') : '');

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
                className={SELECT_CLASS}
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
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="rounded-lg border border-magy-border bg-magy-surface-2/40 p-3 flex flex-col gap-3">
            <p className="text-xs font-bold text-magy-violet-text uppercase">
              {t(`blog.editor.${language}`)}
            </p>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.title')}</label>
              <Input
                value={title[language] ?? ''}
                onChange={(e) => setTitle((prev) => ({ ...prev, [language]: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.summary')}</label>
              <Input
                value={summary[language] ?? ''}
                onChange={(e) => setSummary((prev) => ({ ...prev, [language]: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('blog.editor.content')}</label>
              <textarea
                value={contentMd[language] ?? ''}
                onChange={(e) => setContentMd((prev) => ({ ...prev, [language]: e.target.value }))}
                rows={EDITOR_ROWS}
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
              {publishing ? BUSY_LABEL : t(editing ? 'blog.editor.save' : 'blog.editor.publish')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
