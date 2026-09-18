import { useEffect } from 'react';
import { toast } from 'sonner';
import { useChatStore } from '../store/useChatStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useT } from '@/i18n/useI18nStore';

/**
 * Watches for incoming messages (DM + project chat) and raises a toast with
 * a quick "Open" action, so a reply doesn't require navigating into
 * Community/Projects first. Mount once, near the root.
 */
export const ChatNotifications: React.FC<{
  onOpenDm: (peerUid: string) => void;
  onOpenProjects: () => void;
}> = ({ onOpenDm, onOpenProjects }) => {
  const t = useT();
  const incoming = useChatStore((state) => state.incoming);
  const clearIncoming = useChatStore((state) => state.clearIncoming);
  const dockOpen = useChatStore((state) => state.dockOpen);
  const openPeerUid = useChatStore((state) => state.peerUid);
  const friends = useCommunityStore((state) => state.friends);

  const incomingProjectMessage = useTeamStore((state) => state.incomingProjectMessage);
  const clearIncomingProjectMessage = useTeamStore((state) => state.clearIncomingProjectMessage);

  useEffect(() => {
    if (!incoming) return;
    /** Already looking at this exact thread with the dock open — no need to interrupt. */
    if (dockOpen && openPeerUid === incoming.senderUid) {
      clearIncoming();
      return;
    }
    const sender = friends.find((f) => f.uid === incoming.senderUid);
    const name = sender ? sender.username || sender.displayName || sender.email : t('community.noName');
    toast(`${name}: ${incoming.text}`, {
      action: {
        label: t('chat.openToast'),
        onClick: () => onOpenDm(incoming.senderUid),
      },
    });
    clearIncoming();
  }, [incoming, dockOpen, openPeerUid, friends, t, onOpenDm, clearIncoming]);

  useEffect(() => {
    if (!incomingProjectMessage) return;
    toast(`${incomingProjectMessage.senderEmoji} ${incomingProjectMessage.senderName}: ${incomingProjectMessage.text}`, {
      action: {
        label: t('chat.openToast'),
        onClick: onOpenProjects,
      },
    });
    clearIncomingProjectMessage();
  }, [incomingProjectMessage, t, onOpenProjects, clearIncomingProjectMessage]);

  return null;
};
