import React, { useState } from 'react';
import { useT, useI18nStore } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckIcon, PencilIcon, Trash2Icon, XIcon } from 'lucide-react';

interface MessageBubbleProps {
  mine: boolean;
  /** Name shown above the bubble in group chats (hidden for 1-on-1). */
  authorLabel?: string;
  text: string;
  at: string;
  editedAt?: string;
  /** True when someone else already saw this message (✓✓). */
  seenByOthers?: boolean;
  onSave?: (text: string) => void;
  onDelete?: () => void;
}

/** Renders text with @username tokens highlighted. */
const RichText: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(@[\p{L}\p{N}_.-]+)/gu);
  return (
    <>
      {parts.map((part, i) =>
        /^@[\p{L}\p{N}_.-]+$/u.test(part) ? (
          <b key={i} className="text-magy-violet-text">
            {part}
          </b>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
};

/**
 * One chat bubble: left-aligned for the peer, right-aligned for me.
 * Own messages support inline edit (sets `editedAt` → «edited» badge) and delete.
 */
export const MessageBubble: React.FC<MessageBubbleProps> = ({
  mine,
  authorLabel,
  text,
  at,
  editedAt,
  seenByOthers,
  onSave,
  onDelete,
}) => {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);

  const language = useI18nStore((state) => state.language);
  const time = new Date(at).toLocaleString(language === 'uk' ? 'uk-UA' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(new Date(at).toDateString() === new Date().toDateString()
      ? {}
      : { day: 'numeric', month: 'short' }),
  });

  const commit = () => {
    if (draft.trim() && draft.trim() !== text) onSave?.(draft);
    setEditing(false);
  };

  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-xl px-3 py-1.5 ${
          mine ? 'bg-magy-violet-primary/25 border border-magy-violet-primary/40' : 'bg-magy-surface-2 border border-magy-border'
        }`}
      >
        {!mine && authorLabel && (
          <p className="text-[11px] font-bold text-magy-violet-text truncate">{authorLabel}</p>
        )}
        {editing ? (
          <div className="flex items-center gap-1 py-0.5">
            <Input
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit();
                if (e.key === 'Escape') {
                  setDraft(text);
                  setEditing(false);
                }
              }}
              className="h-7 text-xs bg-magy-surface border-magy-border text-magy-text"
            />
            <Button size="icon-xs" variant="ghost" onClick={commit} aria-label={t('chat.save')}>
              <CheckIcon className="size-3.5 text-magy-teal-text" />
            </Button>
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => {
                setDraft(text);
                setEditing(false);
              }}
              aria-label={t('chat.cancel')}
            >
              <XIcon className="size-3.5 text-magy-muted" />
            </Button>
          </div>
        ) : (
          <p className="text-xs text-magy-text whitespace-pre-wrap break-words leading-relaxed">
            <RichText text={text} />
          </p>
        )}
        <div className="flex items-center gap-1 justify-end mt-0.5">
          {editedAt && <span className="text-[10px] text-magy-muted italic">{t('chat.edited')}</span>}
          <span className="text-[10px] text-magy-muted">{time}</span>
          {mine && seenByOthers !== undefined && (
            <span
              className={`text-[10px] leading-none ${seenByOthers ? 'text-magy-teal-text' : 'text-magy-muted'}`}
              title={t(seenByOthers ? 'chat.seen' : 'chat.sent')}
            >
              {seenByOthers ? '✓✓' : '✓'}
            </span>
          )}
          {mine && !editing && (onSave || onDelete) && (
            <span className="flex items-center">
              {onSave && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(text);
                    setEditing(true);
                  }}
                  aria-label={t('chat.edit')}
                  className="text-magy-muted hover:text-magy-text p-0.5"
                >
                  <PencilIcon className="size-3" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  aria-label={t('chat.delete')}
                  className="text-magy-muted hover:text-magy-error-text p-0.5"
                >
                  <Trash2Icon className="size-3" />
                </button>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
