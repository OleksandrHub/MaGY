import React, { useEffect, useMemo, useState } from 'react';
import { useTaskCommentStore } from '../store/useTaskCommentStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import type { TaskComment } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MessageSquareTextIcon, SendIcon } from 'lucide-react';
import { MessageBubble } from '@/modules/chat/components/MessageBubble';

interface MentionCandidate {
  uid: string;
  names: string[];
}

interface TaskCommentsProps {
  taskId: string;
  /** Who may read the thread (me alone, or the project members for shared tasks). */
  memberUids: string[];
  /** Directory used to resolve @username mentions. */
  candidates: MentionCandidate[];
  /** Collapsed into a toggle button with a count badge (used in dense lists). */
  collapsible?: boolean;
}

/**
 * Comment thread of a single task with @username mentions.
 * Mentioned users get a one-time toast (see the store subscription).
 */
const EMPTY_COMMENTS: TaskComment[] = [];

export const TaskComments: React.FC<TaskCommentsProps> = ({
  taskId,
  memberUids,
  candidates,
  collapsible = false,
}) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const userName = useSettingsStore((state) => state.userName);
  const comments = useTaskCommentStore((state) => state.byTask[taskId]) ?? EMPTY_COMMENTS;
  const ensureTask = useTaskCommentStore((state) => state.ensureTask);
  const releaseTask = useTaskCommentStore((state) => state.releaseTask);
  const addComment = useTaskCommentStore((state) => state.addComment);
  const editComment = useTaskCommentStore((state) => state.editComment);
  const deleteComment = useTaskCommentStore((state) => state.deleteComment);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(!collapsible);

  const me = authUser?.uid ?? '';
  const myName = userName || authUser?.email.split('@')[0] || 'Me';
  const audience = useMemo(() => [...new Set(memberUids.length > 0 ? memberUids : [me])], [memberUids, me]);

  useEffect(() => {
    if (!taskId) return;
    ensureTask(taskId);
    return () => releaseTask(taskId);
  }, [taskId, ensureTask, releaseTask]);

  const handleSend = () => {
    if (!draft.trim() || sending || !me) return;
    setSending(true);
    void addComment(taskId, draft, { uid: me, name: myName }, candidates, audience).then((ok) => {
      setSending(false);
      if (ok) setDraft('');
    });
  };

  /** @username hint built from the directory (up to 5 names). */
  const hintNames = useMemo(
    () =>
      candidates
        .flatMap((c) => c.names)
        .filter((n, i, arr) => n && !n.includes('@') && arr.indexOf(n) === i)
        .slice(0, 5),
    [candidates]
  );

  if (collapsible && !open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-[11px] text-magy-muted hover:text-magy-text cursor-pointer"
      >
        <MessageSquareTextIcon className="size-3.5" />
        {t('comments.toggle')}
        {comments.length > 0 && (
          <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border px-1.5">
            {comments.length}
          </Badge>
        )}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {collapsible && (
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex items-center gap-1.5 text-[11px] text-magy-muted hover:text-magy-text cursor-pointer self-start"
        >
          <MessageSquareTextIcon className="size-3.5" />
          {t('comments.toggle')}
          {comments.length > 0 && (
            <Badge className="bg-magy-surface-2 text-magy-muted border border-magy-border px-1.5">
              {comments.length}
            </Badge>
          )}
        </button>
      )}
      {comments.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {comments.map((c) => (
            <MessageBubble
              key={c.id}
              mine={c.authorUid === me}
              authorLabel={c.authorUid === me ? undefined : c.authorName}
              text={c.text}
              at={c.at}
              editedAt={c.editedAt}
              onSave={c.authorUid === me ? (text) => void editComment(c, text, candidates) : undefined}
              onDelete={c.authorUid === me ? () => void deleteComment(c.id) : undefined}
            />
          ))}
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder={
            hintNames.length > 0 ? t('chat.placeholderMention') : t('comments.placeholder')
          }
          className="flex-1 bg-magy-surface-2 border-magy-border text-magy-text text-xs h-8"
        />
        <Button
          size="sm"
          disabled={sending || !draft.trim()}
          onClick={handleSend}
          className="h-8 px-2 text-xs border-magy-border shrink-0"
          variant="outline"
        >
          <SendIcon className="size-3.5" />
        </Button>
      </div>
      {hintNames.length > 0 && (
        <p className="text-[10px] text-magy-muted">
          @{(hintNames).join(', @')}
        </p>
      )}
    </div>
  );
};
