import { useAuthStore } from '@/store/useAuthStore';
import { useChatStore, useChatUidRef } from '../store/useChatStore';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageCircleIcon, XIcon } from 'lucide-react';
import { DirectChatBody } from './DirectChat';

/**
 * Floating chat dock: a messenger-style button (bottom-right, above the
 * mobile nav) with the total unread badge, opening a compact panel with
 * the 1-on-1 chats. Part of Community — App.tsx only mounts this while
 * that module is enabled and the user is signed in.
 */
export const ChatDock: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const threads = useChatStore((state) => state.threads);
  const dockOpen = useChatStore((state) => state.dockOpen);
  const setDockOpen = useChatStore((state) => state.setDockOpen);

  const me = authUser?.uid ?? useChatUidRef.current;
  const totalUnread = threads.reduce((sum, th) => sum + (th.unread[me] ?? 0), 0);

  return (
    <>
      {/* Panel */}
      {dockOpen && (
        <div className="fixed z-50 right-4 md:right-6 bottom-40 md:bottom-24 w-[calc(100vw-2rem)] max-w-sm flex flex-col rounded-xl border border-magy-border bg-magy-surface text-magy-text shadow-2xl overflow-hidden max-h-[62vh]">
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

      {/* Floating button */}
      <Button
        onClick={() => setDockOpen(!dockOpen)}
        aria-label={t(dockOpen ? 'chat.close' : 'chat.openDock')}
        title={t(dockOpen ? 'chat.close' : 'chat.openDock')}
        className="fixed z-40 right-4 md:right-6 bottom-24 md:bottom-6 size-12 rounded-full bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! shadow-xl p-0"
      >
        {dockOpen ? (
          <XIcon className="size-5" />
        ) : (
          <MessageCircleIcon className="size-5" />
        )}
        {!dockOpen && totalUnread > 0 && (
          <Badge className="absolute -top-1 -right-1 bg-magy-error! text-magy-dark-bg! font-bold px-1.5 leading-tight">
            {totalUnread}
          </Badge>
        )}
      </Button>
    </>
  );
};
