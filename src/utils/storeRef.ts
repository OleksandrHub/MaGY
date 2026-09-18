// #region Types

export interface StoreRef<T> {
  current: T;
}

// #endregion

// #region Public API

export const createStoreRef = <T,>(initial: T): StoreRef<T> => ({ current: initial });

export const createUidRef = (): StoreRef<string> => createStoreRef('');

export const createEmailRef = (): StoreRef<string> => createStoreRef('');

export const createNameRef = (): StoreRef<string> => createStoreRef('');

// #endregion
