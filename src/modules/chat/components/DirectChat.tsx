import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useChatStore, useChatUidRef } from '../store/useChatStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MessageCircleIcon, SendIcon } from 'lucide-react';
import { AVATAR_COLOR_MAP } from '@/utils/avatar';
import { MessageBubble } from './MessageBubble';
import { PresenceDot } from './PresenceDot';
import { dmChatKey, dmPeerUid, isTypingFresh, sortByAt } from '../utils';

/** 1-on-1 chat with friends: peer list with unread badges + thread + composer. */
export const DirectChat: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const messages = useChatStore((state) => state.messages);
  const typingMarks = useChatStore((state) => state.typingMarks);
  const peerUid = useChatStore((state) => state.peerUid);
  const sending = useChatStore((state) => state.sending);
  const selectPeer = useChatStore((state) => state.selectPeer);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const editMessage = useChatStore((state) => state.editMessage);
  const deleteMessage = useChatStore((state) => state.deleteMessage);
  const markThreadRead = useChatStore((state) => state.markThreadRead);
  const setTyping = useChatStore((state) => state.setTyping);
  const clearTyping = useChatStore((state) => state.clearTyping);

  const me = authUser?.uid ?? useChatUidRef.current;
  const [draft, setDraft] = useState('');
  const lastTypingAt = useRef(0);
  const threadRef = useRef<HTMLDivElement>(null);

  const friendByUid = useMemo(() => new Map(friends.map((f) => [f.uid, f])), [friends]);

  /** Threads grouped by peer, newest first. */
  const threads = useMemo(() => {
    const map = new Map<string, typeof messages>();
    for (const m of messages) {
      const peer = dmPeerUid(m, me);
      const list = map.get(peer) ?? [];
      list.push(m);
      map.set(peer, list);
    }
    return [...map.entries()]
      .map(([uid, list]) => {
        const sorted = sortByAt(list);
        return {
          uid,
          messages: sorted,
          lastAt: sorted[sorted.length - 1]?.at ?? '',
          unread: sorted.filter((m) => m.senderUid !== me && !m.readBy.includes(me)).length,
        };
      })
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }, [messages, me]);

  const totalUnread = threads.reduce((sum, th) => sum + th.unread, 0);
  const active = threads.find((th) => th.uid === peerUid);
  const peer = peerUid ? friendByUid.get(peerUid) : undefined;
  const peerName = peer
    ? peer.username || peer.displayName || peer.email
    : t('community.noName');
  const chatKey = peerUid ? dmChatKey(me, peerUid) : '';

  /** Keep read receipts fresh while the thread is open. */
  useEffect(() => {
    if (peerUid) void markThreadRead(peerUid);
  }, [peerUid, messages, markThreadRead]);

  /** Pin the thread to the bottom on new messages. */
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [active?.messages.length, peerUid]);

  const peerTyping = useMemo(
    () =>
      chatKey
        ? typingMarks.some((mark) => mark.chatKey === chatKey && mark.uid !== me && isTypingFresh(mark.at))
        : false,
    [typingMarks, chatKey, me]
  );

  const handleChange = (value: string) => {
    setDraft(value);
    if (!peerUid) return;
    const now = Date.now();
    if (now - lastTypingAt.current > 3000) {
      lastTypingAt.current = now;
      setTyping(chatKey, [me, peerUid].sort());
    }
  };

  const handleSend = () => {
    if (!peerUid || !draft.trim() || sending) return;
    void sendMessage(peerUid, draft).then((ok) => {
      if (ok) {
        setDraft('');
        lastTypingAt.current = 0;
      }
    });
  };

  const displayName = (uid: string) => {
    if (uid === me) return t('team.you');
    const f = friendByUid.get(uid);
    return f ? f.username || f.displayName || f.email : uid.slice(0, 8);
  };

  return (
    <Card id="direct-chat" className="bg-magy-surface border-magy-border text-magy-text scroll-mt-4">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text flex items-center gap-2">
          <MessageCircleIcon className="size-4 text-magy-teal-primary" />
          {t('chat.title')}
          {totalUnread > 0 && (
            <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">{totalUnread}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {threads.length === 0 && !peerUid ? (
          <p className="text-sm text-magy-muted">{t('chat.empty')}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
            {/* Peer list */}
            <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
              {threads.map((thread) => {
                const f = friendByUid.get(thread.uid);
                const color = AVATAR_COLOR_MAP[f?.avatarColor ?? 'violet'] ?? AVATAR_COLOR_MAP.violet;
                const selected = thread.uid === peerUid;
                return (
                  <button
                    key={thread.uid}
                    type="button"
                    onClick={() => selectPeer(thread.uid)}
                    className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left shrink-0 cursor-pointer transition-colors ${
                      selected ? 'bg-magy-teal-primary/20 border border-magy-teal-primary/50' : 'bg-magy-surface-2 border border-transparent hover:border-magy-border'
                    }`}
                  >
                    <span className="relative shrink-0">
                      <span
                        className="size-7 rounded-full flex items-center justify-center text-xs font-bold border-2"
                        style={{ backgroundColor: color + '26', borderColor: color + '59', color }}
                      >
                        {f?.avatarEmoji ?? displayName(thread.uid).charAt(0).toUpperCase()}
                      </span>
                      <PresenceDot onlineAt={f?.onlineAt} size="size-2" />
                    </span>
                    <span className="min-w-0 flex-1 text-xs text-magy-text truncate">
                      {displayName(thread.uid)}
                    </span>
                    {thread.unread > 0 && (
                      <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold px-1.5">
                        {thread.unread}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Thread */}
            <div className="flex flex-col gap-2 min-w-0">
              {!peerUid ? (
                <p className="text-xs text-magy-muted py-4 text-center">{t('chat.pickPeer')}</p>
              ) : (
                <>
                  <p className="text-xs font-bold text-magy-text truncate">
                    {peerName}
                    {peerTyping && (
                      <span className="ml-2 font-normal text-magy-teal-text animate-pulse">
                        {t('chat.typing')}
                      </span>
                    )}
                  </p>
                  <div ref={threadRef} className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-0.5">
                    {(active?.messages ?? []).map((m) => (
                      <MessageBubble
                        key={m.id}
                        mine={m.senderUid === me}
                        text={m.text}
                        at={m.at}
                        editedAt={m.editedAt}
                        seenByOthers={m.readBy.length > 1}
                        onSave={m.senderUid === me ? (text) => void editMessage(m.id, text) : undefined}
                        onDelete={m.senderUid === me ? () => void deleteMessage(m.id) : undefined}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={draft}
                      onChange={(e) => handleChange(e.target.value)}
                      onBlur={() => chatKey && clearTyping(chatKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSend();
                      }}
                      placeholder={t('chat.placeholder')}
                      className="flex-1 bg-magy-surface-2 border-magy-border text-magy-text text-xs h-8"
                    />
                    <Button
                      size="sm"
                      disabled={sending || !draft.trim()}
                      onClick={handleSend}
                      className="h-8 px-2 text-xs bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold shrink-0"
                    >
                      <SendIcon className="size-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
