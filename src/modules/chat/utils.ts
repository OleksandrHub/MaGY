import { DM_KEY_PREFIX, PROJECT_KEY_PREFIX, PRESENCE_ONLINE_MS, TYPING_TTL_MS } from './constants';
import type { DirectMessage } from './types';

/** Stable chatKey for a 1-on-1 pair (order-independent). */
export const dmChatKey = (a: string, b: string): string =>
  `${DM_KEY_PREFIX}${[a, b].sort().join('_')}`;

/** chatKey for a shared project's chat. */
export const projectChatKey = (projectId: string): string => `${PROJECT_KEY_PREFIX}${projectId}`;

/** The other participant of a DM (participantUids always holds exactly the pair). */
export const dmPeerUid = (message: DirectMessage, me: string): string =>
  message.participantUids.find((uid) => uid !== me) ?? message.senderUid;

/** Chronological copy (Firestore queries skip orderBy to avoid composite indexes). */
export const sortByAt = <T extends { at: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.at.localeCompare(b.at));

/** True when the heartbeat is fresh enough to show the green dot. */
export const isOnline = (onlineAt?: string, now: number = Date.now()): boolean => {
  if (!onlineAt) return false;
  const at = new Date(onlineAt).getTime();
  return Number.isFinite(at) && now - at < PRESENCE_ONLINE_MS;
};

/** True when a typing mark was written within the TTL window. */
export const isTypingFresh = (at: string, now: number = Date.now()): boolean => {
  const time = new Date(at).getTime();
  return Number.isFinite(time) && now - time < TYPING_TTL_MS;
};

/** True when Firestore rejected a query for a missing composite index
 * (happens when firestore.indexes.json isn't deployed/built yet). */
export const isMissingIndex = (error: unknown): boolean =>
  (error as { code?: string })?.code === 'failed-precondition';

/** Extracts @username tokens from a text (letters, digits, _ . -). */
export const extractMentionNames = (text: string): string[] => {
  const names = new Set<string>();
  const re = /@([\p{L}\p{N}_.-]+)/gu;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) names.add(match[1].toLowerCase());
  return [...names];
};

/**
 * Resolves @mention names to uids against a directory of candidates
 * (username, displayName or email prefix — case-insensitive).
 */
export const resolveMentions = (
  text: string,
  candidates: { uid: string; names: string[] }[]
): string[] => {
  const wanted = extractMentionNames(text);
  if (wanted.length === 0) return [];
  const found = new Set<string>();
  for (const candidate of candidates) {
    const known = candidate.names.map((n) => n.toLowerCase());
    if (wanted.some((w) => known.includes(w))) found.add(candidate.uid);
  }
  return [...found];
};
