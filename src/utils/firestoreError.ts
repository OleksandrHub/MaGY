// #region Constants

export const FirestoreErrorCode = {
  FailedPrecondition: 'failed-precondition',
  PermissionDenied: 'permission-denied',
  Unauthenticated: 'unauthenticated',
} as const;

// #endregion

// #region Internal helpers

const codeOf = (error: unknown): string => (error as { code?: string })?.code ?? '';

// #endregion

// #region Public API

export const isMissingIndex = (error: unknown): boolean =>
  codeOf(error) === FirestoreErrorCode.FailedPrecondition;

export const isAccessDenied = (error: unknown): boolean => {
  const code = codeOf(error);
  return (
    code === FirestoreErrorCode.PermissionDenied || code === FirestoreErrorCode.Unauthenticated
  );
};

// #endregion
