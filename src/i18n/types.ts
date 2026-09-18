// #region Types

export type Language = (typeof Language)[keyof typeof Language];

export type Dictionary = Record<string, string>;

// #endregion

// #region Constants

export const Language = {
  Uk: 'uk',
  En: 'en',
} as const;

// #endregion
