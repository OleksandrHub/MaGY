import { useEffect } from 'react';
import { toast } from 'sonner';
import { useChatStore } from '../store/useChatStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useT } from '@/i18n/useI18nStore';
import { userDisplayName } from '@/utils/avatar';
import type { ChatNotificationsProps } from '../types';

// #region Component

export const ChatNotifications: React.FC<ChatNotificationsProps> = ({ onOpenProjects }) => {
  const t = useT();
  const incoming = useChatStore((state) => state.incoming);
  const clearIncoming = useChatStore((state) => state.clearIncoming);
  const dockOpen = useChatStore((state) => state.dockOpen);
  const openPeerUid = useChatStore((state) => state.peerUid);
  const onOpenDm = useChatStore((state) => state.openDock);
  const friends = useCommunityStore((state) => state.friends);

  const incomingProjectMessage = useTeamStore((state) => state.incomingProjectMessage);
  const clearIncomingProjectMessage = useTeamStore((state) => state.clearIncomingProjectMessage);

  useEffect(() => {
    if (!incoming) return;
    if (dockOpen && openPeerUid === incoming.senderUid) {
      clearIncoming();
      return;
    }
    const sender = friends.find((f) => f.uid === incoming.senderUid);
    const name = sender ? userDisplayName(sender) : t('community.noName');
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
    toast(
      `${incomingProjectMessage.senderEmoji} ${incomingProjectMessage.senderName}: ${incomingProjectMessage.text}`,
      {
        action: {
          label: t('chat.openToast'),
          onClick: onOpenProjects,
        },
      }
    );
    clearIncomingProjectMessage();
  }, [incomingProjectMessage, t, onOpenProjects, clearIncomingProjectMessage]);

  return null;
};

// #endregion
