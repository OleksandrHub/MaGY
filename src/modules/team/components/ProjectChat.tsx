import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTeamStore } from '../store/useTeamStore';
import { useChatStore } from '@/modules/chat/store/useChatStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageCircleIcon, SendIcon, CloudOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { MessageBubble } from '@/modules/chat/components/MessageBubble';
import { projectChatKey, isTypingFresh } from '@/modules/chat/utils';

interface ProjectChatProps {
  projectId: string;
  memberUids: string[];
  memberNames: Map<string, string>;
}

/** Live chat of a shared project: thread + composer + typing indicators. */
export const ProjectChat: React.FC<ProjectChatProps> = ({ projectId, memberUids, memberNames }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const available = useTeamStore((state) => state.available);
  const messages = useTeamStore((state) => state.projectMessages);
  const hasMoreProjectChat = useTeamStore((state) => state.hasMoreProjectChat);
  const loadingMoreChat = useTeamStore((state) => state.loadingMoreChat);
  const loadMoreProjectChat = useTeamStore((state) => state.loadMoreProjectChat);
  const sendProjectMessage = useTeamStore((state) => state.sendProjectMessage);
  const editProjectMessage = useTeamStore((state) => state.editProjectMessage);
  const deleteProjectMessage = useTeamStore((state) => state.deleteProjectMessage);
  const markProjectRead = useTeamStore((state) => state.markProjectRead);
  const typingMarks = useChatStore((state) => state.typingMarks);
  const setTyping = useChatStore((state) => state.setTyping);
  const clearTyping = useChatStore((state) => state.clearTyping);

  const me = authUser?.uid ?? '';
  const chatKey = projectChatKey(projectId);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const lastTypingAt = useRef(0);
  const threadRef = useRef<HTMLDivElement>(null);
  /** Set right before loadMoreProjectChat() fires — lets the scroll effect
   * tell "older messages prepended" apart from "a new message arrived". */
  const pendingOlderLoad = useRef(false);
  /** Snapshot of scrollHeight taken just before an older page is prepended. */
  const preLoadScrollHeight = useRef(0);

  useEffect(() => {
    void markProjectRead(projectId);
  }, [projectId, messages, markProjectRead]);

  /** Pin the thread to the bottom on new messages; when the update instead
   * prepended an older page, keep the same messages in view by compensating
   * for the added height instead of jumping to the bottom. */
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (pendingOlderLoad.current) {
      pendingOlderLoad.current = false;
      el.scrollTop += el.scrollHeight - preLoadScrollHeight.current;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, projectId]);

  const handleLoadMore = () => {
    const el = threadRef.current;
    if (el) {
      pendingOlderLoad.current = true;
      preLoadScrollHeight.current = el.scrollHeight;
    }
    void loadMoreProjectChat(projectId);
  };

  /** Fresh typing marks of other members, resolved to names. */
  const typingNames = useMemo(
    () =>
      typingMarks
        .filter((mark) => mark.chatKey === chatKey && mark.uid !== me && isTypingFresh(mark.at))
        .map((mark) => memberNames.get(mark.uid) ?? t('team.you')),
    [typingMarks, chatKey, me, memberNames, t]
  );

  const handleChange = (value: string) => {
    setDraft(value);
    const now = Date.now();
    if (now - lastTypingAt.current > 3000) {
      lastTypingAt.current = now;
      setTyping(chatKey, memberUids);
    }
  };

  const handleSend = () => {
    if (!draft.trim() || sending) return;
    setSending(true);
    void sendProjectMessage(projectId, draft).then((ok) => {
      setSending(false);
      if (ok) {
        setDraft('');
        lastTypingAt.current = 0;
      } else {
        toast.error(t('chat.sendFailed'));
      }
    });
  };

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text flex items-center gap-2">
          <MessageCircleIcon className="size-4 text-magy-violet-primary" />
          {t('team.chat.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 flex flex-col gap-2">
        {!available && (
          <div className="rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-3 flex items-start gap-2">
            <CloudOffIcon className="size-4 text-magy-warning-text shrink-0 mt-0.5" />
            <p className="text-[11px] text-magy-warning-text/90">{t('chat.offline')}</p>
          </div>
        )}
        <div ref={threadRef} className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-0.5">
          {messages.length === 0 ? (
            <p className="text-xs text-magy-muted">{t('team.chat.empty')}</p>
          ) : (
            <>
              {hasMoreProjectChat && (
                <button
                  type="button"
                  disabled={loadingMoreChat}
                  onClick={handleLoadMore}
                  className="text-[11px] text-magy-violet-text hover:text-magy-text cursor-pointer self-center py-1"
                >
                  {loadingMoreChat ? '…' : t('chat.loadOlder')}
                </button>
              )}
              {messages.map((m) => (
              <MessageBubble
                key={m.id}
                mine={m.senderUid === me}
                authorLabel={m.senderUid === me ? undefined : `${m.senderEmoji} ${m.senderName}`}
                text={m.text}
                at={m.at}
                editedAt={m.editedAt}
                seenByOthers={m.readBy.length > 1}
                onSave={m.senderUid === me ? (text) => void editProjectMessage(m.id, projectId, text) : undefined}
                onDelete={m.senderUid === me ? () => void deleteProjectMessage(m.id, projectId) : undefined}
              />
              ))}
            </>
          )}
        </div>
        {typingNames.length > 0 && (
          <p className="text-[11px] text-magy-teal-text animate-pulse">
            {typingNames.join(', ')} {t('chat.typing')}
          </p>
        )}
        <div className="flex items-center gap-1.5">
          <Input
            value={draft}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={() => clearTyping(chatKey)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder={t('team.chat.placeholder')}
            className="flex-1 bg-magy-surface-2 border-magy-border text-magy-text text-xs h-8"
          />
          <Button
            size="sm"
            disabled={sending || !draft.trim()}
            onClick={handleSend}
            className="h-8 px-2 text-xs bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold shrink-0"
          >
            <SendIcon className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
