import React, { useEffect, useState } from 'react';
import { useSupportStore, type Suggestion, type SuggestionComment, type SuggestionStatus, type SuggestionType, SUGGESTION_STATUSES, SUGGESTION_TYPES } from './store/useSupportStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CloudOffIcon, FilterIcon, LightbulbIcon, SendIcon, Trash2Icon, ShieldCheckIcon } from 'lucide-react';
import { useSupportUidRef, useSupportEmailRef, useSupportNameRef } from './store/useSupportStore';

/** Brand palette per suggestion status. */
const STATUS_STYLES: Record<SuggestionStatus, { badge: string; labelClass: string }> = {
  NEW: { badge: 'bg-magy-violet-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-violet-text' },
  REVIEWED: { badge: 'bg-magy-teal-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-teal-text' },
  PLANNED: { badge: 'bg-magy-lime-primary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-lime-text' },
  DONE: { badge: 'bg-magy-teal-secondary! text-magy-dark-bg! font-bold', labelClass: 'text-magy-teal-text' },
  DECLINED: { badge: 'bg-magy-error! text-magy-dark-bg! font-bold', labelClass: 'text-magy-error-text' },
};

const TYPE_STYLES: Record<SuggestionType, string> = {
  IDEA: 'bg-magy-surface-2 text-magy-violet-text border border-magy-violet-primary/40',
  BUG: 'bg-magy-surface-2 text-magy-error-text border border-magy-error/50',
  IMPROVEMENT: 'bg-magy-surface-2 text-magy-teal-text border border-magy-teal-primary/40',
};

/** Colored status badge. */
const StatusBadge: React.FC<{ status: SuggestionStatus }> = ({ status }) => {
  const t = useT();
  return <Badge className={STATUS_STYLES[status].badge}>{t(`support.status.${status}`)}</Badge>;
};

/** A single suggestion as its own Pinterest-style card. */
const SuggestionCard: React.FC<{ item: Suggestion; isAdmin: boolean }> = ({ item, isAdmin }) => {
  const t = useT();
  const setStatus = useSupportStore((state) => state.setStatus);
  const deleteSuggestion = useSupportStore((state) => state.deleteSuggestion);
  const addComment = useSupportStore((state) => state.addComment);
  const deleteComment = useSupportStore((state) => state.deleteComment);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);
  const date = new Date(item.createdAt).toLocaleDateString();

  const handleComment = async () => {
    if (!commentText.trim() || commenting) return;
    setCommenting(true);
    const ok = await addComment(item.id, commentText);
    setCommenting(false);
    if (ok) setCommentText('');
  };

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardContent className="flex flex-col gap-2.5 p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-magy-text font-bold leading-snug break-words">{item.title}</p>
            <p className="text-[11px] text-magy-muted mt-0.5">
              {t(`support.type.${item.type}`)} ·{' '}
              {item.module ? t(`modules.${item.module}`) : t('support.noModule')} · {date}
              {isAdmin && ` · ${item.authorName || item.authorEmail}`}
            </p>
          </div>
          <StatusBadge status={item.status} />
        </div>
        {item.description && (
          <p className="text-xs text-magy-muted whitespace-pre-wrap leading-relaxed break-words">{item.description}</p>
        )}

        {/* Clarification thread */}
        {(item.comments?.length ?? 0) > 0 && (
          <div className="flex flex-col gap-1.5 pt-1 border-t border-magy-border/60">
            <p className="text-[11px] text-magy-muted font-bold uppercase">{t('support.comment.title')}</p>
            {(item.comments ?? []).map((comment: SuggestionComment) => (
              <div key={comment.id} className="rounded-md bg-magy-surface-2 px-2 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-magy-text">{comment.authorName || comment.authorEmail}</p>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-magy-muted">
                      {comment.at ? new Date(comment.at).toLocaleDateString() : ''}
                    </span>
                    {(isAdmin || comment.userId === item.userId) && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t('support.delete')}
                        onClick={() => void deleteComment(item.id, comment.id)}
                        className="text-magy-muted hover:text-magy-error-text"
                      >
                        <Trash2Icon className="size-3" />
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-magy-muted whitespace-pre-wrap break-words mt-0.5">{comment.text}</p>
              </div>
            ))}
          </div>
        )}

        {/* Comment composer */}
        <div className="flex items-center gap-1.5">
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={t('support.comment.placeholder')}
            className="flex-1 bg-magy-surface-2 border-magy-border text-magy-text text-xs h-8"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleComment();
            }}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={commenting || !commentText.trim()}
            onClick={() => void handleComment()}
            className="h-8 px-2 text-xs border-magy-border text-magy-muted hover:text-magy-text shrink-0"
          >
            <SendIcon className="size-3.5" />
            {t('support.comment.send')}
          </Button>
        </div>

        <div className="flex items-center gap-1.5 pt-1 border-t border-magy-border/60">
          <Badge className={TYPE_STYLES[item.type]}>{t(`support.type.${item.type}`)}</Badge>
          <div className="flex-1" />
          {isAdmin && (
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {SUGGESTION_STATUSES.filter((s) => s !== item.status).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => void setStatus(item.id, status)}
                  className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_STYLES[status].labelClass} hover:bg-magy-surface-2/70 border border-magy-border`}
                >
                  {t(`support.status.${status}`)}
                </button>
              ))}
            </div>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => void deleteSuggestion(item.id)}
            aria-label={t('support.delete')}
            className="text-magy-muted hover:text-magy-error-text shrink-0"
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

/** Suggestion form: title, description, target module, type. */
const SuggestionForm: React.FC = () => {
  const t = useT();
  const submitting = useSupportStore((state) => state.submitting);
  const submitSuggestion = useSupportStore((state) => state.submitSuggestion);
  const modules = useModuleStore((state) => state.modules);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [module, setModule] = useState('tasks');
  const [type, setType] = useState<SuggestionType>('IDEA');
  const [error, setError] = useState('');

  /** Modules the user can target (labelKey resolved via translations), plus «no module». */
  const moduleOptions = [
    { key: '', label: t('support.noModule') },
    ...(Object.keys(modules) as Array<keyof typeof modules>)
      .filter((key) => modules[key] && key !== 'support')
      .map((key) => ({ key, label: t(`modules.${key}`) })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError(t('support.errorTitle'));
      return;
    }
    const ok = await submitSuggestion({ module, type, title, description });
    if (ok) {
      setTitle('');
      setDescription('');
      setType('IDEA');
    }
  };

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
          <LightbulbIcon className="size-4 text-magy-lime-primary" />
          {t('support.form.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.form.titleLabel')}</label>
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder={t('support.form.titlePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
          </div>
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.form.descriptionLabel')}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('support.form.descriptionPlaceholder')}
              rows={4}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text resize-y focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('support.form.moduleLabel')}</label>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                {moduleOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('support.form.typeLabel')}</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as SuggestionType)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                {SUGGESTION_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {t(`support.type.${option}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-magy-error-text">{error}</p>}
          <Button
            type="submit"
            disabled={submitting}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <SendIcon className="size-4" />
            {submitting ? '…' : t('support.form.submit')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export const SupportModule: React.FC = () => {
  const t = useT();
  const { available, ready, isAdmin, suggestions } = useSupportStore();
  const authUser = useAuthStore((state) => state.user);
  const [statusFilter, setStatusFilter] = useState<SuggestionStatus | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<SuggestionType | 'ALL'>('ALL');

  /** Suggestions matching the active status/type filters. */
  const filtered = suggestions.filter(
    (item) =>
      (statusFilter === 'ALL' || item.status === statusFilter) &&
      (typeFilter === 'ALL' || item.type === typeFilter)
  );

  /** Keep current user refs for Firestore writes. */
  useEffect(() => {
    useSupportUidRef.current = authUser?.uid ?? '';
    useSupportEmailRef.current = authUser?.email ?? '';
    useSupportNameRef.current = useSettingsStore.getState().userName;
  }, [authUser?.uid, authUser?.email]);

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('support.title')}</h2>
        <p className="text-xs text-magy-muted mt-1">{t('support.subtitle')}</p>
      </div>

      {ready && !available && (
        <div className="mb-6 rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-4 flex items-start gap-3">
          <CloudOffIcon className="size-5 text-magy-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-magy-warning-text">{t('support.unavailable')}</p>
            <p className="text-xs text-magy-warning-text/80 mt-1">{t('support.unavailableHint')}</p>
          </div>
        </div>
      )}

      {!ready ? (
        <p className="text-magy-muted">{t('support.loading')}</p>
      ) : (
        <>
          {/* Filters: full-width row above the masonry grid */}
          {suggestions.length > 0 && (
            <div className="mb-6">
              <Card className="bg-magy-surface border-magy-border text-magy-text">
                <CardContent className="flex flex-col gap-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-magy-violet-text flex items-center gap-1.5">
                      <FilterIcon className="size-4 text-magy-violet-primary" />
                      {t(isAdmin ? 'support.list.titleAdmin' : 'support.list.title')}
                    </span>
                    <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border">
                      {filtered.length} / {suggestions.length}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-magy-muted mb-1 block">{t('support.filter.status')}</label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as SuggestionStatus | 'ALL')}
                        className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
                      >
                        <option value="ALL">{t('support.filter.all')}</option>
                        {SUGGESTION_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {t(`support.status.${status}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-magy-muted mb-1 block">{t('support.filter.type')}</label>
                      <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value as SuggestionType | 'ALL')}
                        className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-1.5 text-xs text-magy-text"
                      >
                        <option value="ALL">{t('support.filter.all')}</option>
                        {SUGGESTION_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {t(`support.type.${type}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Masonry>
            <SuggestionForm />

            {/* Suggestions — each one is its own Pinterest-style card */}
            {suggestions.length === 0 ? (
              <Card className="bg-magy-surface border-magy-border text-magy-text">
                <CardHeader>
                  <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
                    <ShieldCheckIcon className="size-4 text-magy-violet-primary" />
                    {t(isAdmin ? 'support.list.titleAdmin' : 'support.list.title')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-magy-muted">{t('support.list.empty')}</p>
                </CardContent>
              </Card>
            ) : filtered.length === 0 ? (
              <Card className="bg-magy-surface border-magy-border text-magy-text">
                <CardContent>
                  <p className="text-sm text-magy-muted">{t('support.filter.empty')}</p>
                </CardContent>
              </Card>
            ) : (
              filtered.map((item) => <SuggestionCard key={item.id} item={item} isAdmin={isAdmin} />)
            )}
          </Masonry>
        </>
      )}
    </div>
  );
};
