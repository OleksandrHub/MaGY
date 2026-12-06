import { useAuthStore } from '@/store/useAuthStore';
import { useChatStore, useChatUidRef } from '../store/useChatStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageCircleIcon, XIcon } from 'lucide-react';
import { DirectChatBody } from './DirectChat';
import { FLOATING_CHAT_BUTTON_POSITION, FLOATING_CHAT_PANEL_POSITION } from '@/components/layout/types';

// #region Component

export const ChatDock: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const threads = useChatStore((state) => state.threads);
  const dockOpen = useChatStore((state) => state.dockOpen);
  const setDockOpen = useChatStore((state) => state.setDockOpen);
  const selectPeer = useChatStore((state) => state.selectPeer);

  const me = authUser?.uid ?? useChatUidRef.current;
  const totalUnread = threads.reduce((sum, th) => sum + (th.unread[me] ?? 0), 0);

  return (
    <>
      {dockOpen && (
        <div className={`fixed z-50 ${FLOATING_CHAT_PANEL_POSITION} w-[calc(100vw-2rem)] max-w-sm flex flex-col rounded-xl border border-magy-border bg-magy-surface text-magy-text shadow-2xl overflow-hidden max-h-[62vh]`}>
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-magy-border shrink-0">
            <MessageCircleIcon className="size-4 text-magy-teal-primary shrink-0" />
            <span className="text-sm font-bold text-magy-teal-text flex-1 truncate">
              {t('chat.title')}
            </span>
            {totalUnread > 0 && (
              <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">
                {totalUnread}
              </Badge>
            )}
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => setDockOpen(false)}
              aria-label={t('chat.close')}
              className="text-magy-muted hover:text-magy-text shrink-0"
            >
              <XIcon className="size-4" />
            </Button>
          </div>
          <div className="p-3 overflow-y-auto">
            <DirectChatBody />
          </div>
        </div>
      )}

      <Button
        onClick={() => {
          if (dockOpen) {
            setDockOpen(false);
            return;
          }
          if (totalUnread > 0) selectPeer(null);
          setDockOpen(true);
        }}
        aria-label={t(dockOpen ? 'chat.close' : 'chat.openDock')}
        title={t(dockOpen ? 'chat.close' : 'chat.openDock')}
        className={`fixed z-40 ${FLOATING_CHAT_BUTTON_POSITION} size-12 rounded-full bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! shadow-xl p-0`}
      >
        {dockOpen ? <XIcon className="size-5" /> : <MessageCircleIcon className="size-5" />}
        {!dockOpen && totalUnread > 0 && (
          <Badge className="absolute -top-1 -right-1 bg-magy-error! text-magy-dark-bg! font-bold px-1.5 leading-tight">
            {totalUnread}
          </Badge>
        )}
      </Button>
    </>
  );
};

// #endregion
