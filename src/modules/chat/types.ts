import type { DirectMessage, ProjectMessage, ChatTyping } from '@/types';

/** Re-exported so chat UI imports from one place. */
export type { DirectMessage, ProjectMessage, ChatTyping };

/** A DM thread with its peer, derived from the flat message list. */
export interface DirectThread {
  peerUid: string;
  messages: DirectMessage[];
  unread: number;
  lastAt: string;
}
