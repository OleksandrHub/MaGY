import React, { useState } from 'react';
import { useSupportStore } from '../store/useSupportStore';
import { SUGGESTION_STATUSES, STATUS_STYLES, TYPE_STYLES } from '../constants';
import type { Suggestion, SuggestionComment } from '../types';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SendIcon, Trash2Icon } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

interface SuggestionCardProps {
  item: Suggestion;
  isAdmin: boolean;
}

/** A single suggestion as its own Pinterest-style card. */
export const SuggestionCard: React.FC<SuggestionCardProps> = ({ item, isAdmin }) => {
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
