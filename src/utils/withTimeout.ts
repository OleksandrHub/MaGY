// #region Constants

export const DEFAULT_TIMEOUT_MS = 6000;

export const TIMEOUT_ERROR_MESSAGE = 'Firestore request timed out';

// #endregion

// #region Public API

export const withTimeout = <T,>(
  promise: Promise<T>,
  ms: number = DEFAULT_TIMEOUT_MS
): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(TIMEOUT_ERROR_MESSAGE)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });

// #endregion
