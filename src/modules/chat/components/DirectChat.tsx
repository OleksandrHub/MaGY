import { useEffect, useMemo, useRef, useState } from 'react';
import { useChatStore, useChatUidRef } from '../store/useChatStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SendIcon, CloudOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { avatarSwatch, userDisplayName, AVATAR_SIZE } from '@/utils/avatar';
import { BUSY_LABEL } from '@/utils/ui';
import { MessageBubble } from './MessageBubble';
import { PresenceDot } from './PresenceDot';
import { dmChatKey, isTypingFresh } from '../utils';
import { TYPING_THROTTLE_MS, PresenceDotSize } from '../types';

// #region Component

export const DirectChatBody: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const available = useChatStore((state) => state.available);
  const ready = useChatStore((state) => state.ready);
  const denied = useChatStore((state) => state.denied);
  const threads = useChatStore((state) => state.threads);
  const messages = useChatStore((state) => state.messages);
  const hasMore = useChatStore((state) => state.hasMore);
  const loadingMore = useChatStore((state) => state.loadingMore);
  const loadMore = useChatStore((state) => state.loadMore);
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
  const pendingOlderLoad = useRef(false);
  const preLoadScrollHeight = useRef(0);

  const friendByUid = useMemo(() => new Map(friends.map((f) => [f.uid, f])), [friends]);

  const threadByPeer = useMemo(() => {
    const map = new Map<string, (typeof threads)[number]>();
    for (const th of threads) {
      const peer = th.participantUids.find((uid) => uid !== me) ?? th.lastSenderUid;
      map.set(peer, th);
    }
    return map;
  }, [threads, me]);

  const peerUids = useMemo(() => {
    const ids = [...threadByPeer.keys()];
    if (peerUid && !ids.includes(peerUid)) ids.push(peerUid);
    return ids;
  }, [threadByPeer, peerUid]);

  const showPeerList = peerUids.length > 1;
  const peer = peerUid ? friendByUid.get(peerUid) : undefined;
  const peerName = peer ? userDisplayName(peer) : t('community.noName');
  const chatKey = peerUid ? dmChatKey(me, peerUid) : '';

  const displayName = (uid: string) => {
    if (uid === me) return t('team.you');
    const friend = friendByUid.get(uid);
    return friend ? userDisplayName(friend) : uid.slice(0, 8);
  };

  useEffect(() => {
    if (peerUid) void markThreadRead(peerUid);
  }, [peerUid, messages, markThreadRead]);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (pendingOlderLoad.current) {
      pendingOlderLoad.current = false;
      el.scrollTop += el.scrollHeight - preLoadScrollHeight.current;
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [messages.length, peerUid]);

  const handleLoadMore = () => {
    const el = threadRef.current;
    if (el) {
      pendingOlderLoad.current = true;
      preLoadScrollHeight.current = el.scrollHeight;
    }
    void loadMore();
  };

  const peerTyping = useMemo(
    () =>
      chatKey
        ? typingMarks.some(
            (mark) => mark.chatKey === chatKey && mark.uid !== me && isTypingFresh(mark.at)
          )
        : false,
    [typingMarks, chatKey, me]
  );

  const handleChange = (value: string) => {
    setDraft(value);
    if (!peerUid) return;
    const now = Date.now();
    if (now - lastTypingAt.current > TYPING_THROTTLE_MS) {
      lastTypingAt.current = now;
      setTyping(chatKey, [me, peerUid].sort());
    }
  };

  const handleSend = () => {
    if (!peerUid || !draft.trim() || sending) return;
    void sendMessage(peerUid, draft).then((ok) => {
      if (!ok) {
        toast.error(t('chat.sendFailed'));
        return;
      }
      setDraft('');
      lastTypingAt.current = 0;
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {ready && !available && (
        <div className="rounded-lg border border-magy-warning/50 bg-magy-warning/10 p-3 flex items-start gap-2">
          <CloudOffIcon className="size-4 text-magy-warning-text shrink-0 mt-0.5" />
          <p className="text-[11px] text-magy-warning-text/90">
            {t(denied ? 'chat.offlineDenied' : 'chat.offline')}
          </p>
        </div>
      )}
      {threads.length === 0 && !peerUid ? (
        <p className="text-sm text-magy-muted">{t('chat.empty')}</p>
      ) : (
        <div
          className={`grid grid-cols-1 gap-3 ${showPeerList ? 'sm:grid-cols-[140px_1fr]' : ''}`}
        >
          {showPeerList && (
            <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
              {peerUids.map((uid) => {
                const thread = threadByPeer.get(uid);
                const unread = thread?.unread[me] ?? 0;
                const snippet = thread?.lastText ?? '';
                const friend = friendByUid.get(uid);
                const selected = uid === peerUid;
                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => selectPeer(uid)}
                    className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left shrink-0 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-magy-teal-primary/20 border border-magy-teal-primary/50'
                        : 'bg-magy-surface-2 border border-transparent hover:border-magy-border'
                    }`}
                  >
                    <span className="relative shrink-0">
                      <span
                        className={`${AVATAR_SIZE.Small} rounded-full flex items-center justify-center text-xs font-bold border-2`}
                        style={avatarSwatch(friend?.avatarColor)}
                      >
                        {friend?.avatarEmoji ?? displayName(uid).charAt(0).toUpperCase()}
                      </span>
                      <PresenceDot onlineAt={friend?.onlineAt} size={PresenceDotSize.Small} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-magy-text truncate">
                        {displayName(uid)}
                      </span>
                      {snippet && (
                        <span className="block text-[10px] text-magy-muted truncate">
                          {snippet}
                        </span>
                      )}
                    </span>
                    {unread > 0 && (
                      <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold px-1.5">
                        {unread}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          )}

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
                <div
                  ref={threadRef}
                  className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pr-0.5"
                >
                  {hasMore && (
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      className="text-[11px] text-magy-teal-text hover:text-magy-text cursor-pointer self-center py-1"
                    >
                      {loadingMore ? BUSY_LABEL : t('chat.loadOlder')}
                    </button>
                  )}
                  {messages.map((m) => {
                    const mine = m.senderUid === me;
                    return (
                      <MessageBubble
                        key={m.id}
                        mine={mine}
                        text={m.text}
                        at={m.at}
                        editedAt={m.editedAt}
                        seenByOthers={m.readBy.length > 1}
                        onSave={mine ? (text) => void editMessage(m.id, text) : undefined}
                        onDelete={mine ? () => void deleteMessage(m.id) : undefined}
                      />
                    );
                  })}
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
    </div>
  );
};

// #endregion
