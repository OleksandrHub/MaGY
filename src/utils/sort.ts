// #region Public API

export const sortByAt = <T extends { at: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.at.localeCompare(b.at));

export const sortByAtDesc = <T extends { at: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => b.at.localeCompare(a.at));

// #endregion
