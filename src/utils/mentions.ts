// #region Types

export interface MentionCandidate {
  uid: string;
  names: string[];
}

// #endregion

// #region Constants

export const MENTION_TOKEN = /@([\p{L}\p{N}_.-]+)/gu;

export const MENTION_SPLIT = /(@[\p{L}\p{N}_.-]+)/gu;

export const MENTION_EXACT = /^@[\p{L}\p{N}_.-]+$/u;

// #endregion

// #region Public API

export const extractMentionNames = (text: string): string[] => {
  const names = new Set<string>();
  const pattern = new RegExp(MENTION_TOKEN);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) names.add(match[1].toLowerCase());
  return [...names];
};

export const resolveMentions = (text: string, candidates: MentionCandidate[]): string[] => {
  const wanted = extractMentionNames(text);
  if (wanted.length === 0) return [];
  const found = new Set<string>();
  for (const candidate of candidates) {
    const known = candidate.names.map((name) => name.toLowerCase());
    if (wanted.some((name) => known.includes(name))) found.add(candidate.uid);
  }
  return [...found];
};

// #endregion
