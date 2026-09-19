// #region Constants

export const BYTE_UNITS = ['B', 'KB', 'MB', 'GB'] as const;

const BYTE_STEP = 1024;

// Longest entity name (task, project, goal, note) shown in full. Past this the
// name is cut and «…» appended — see docs/dev/long-name-truncation.md.
export const NAME_LIMIT = 20;

const ELLIPSIS = '…';

// #endregion

// #region Public API

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 ${BYTE_UNITS[0]}`;
  let value = bytes;
  let unit = 0;
  while (value >= BYTE_STEP && unit < BYTE_UNITS.length - 1) {
    value /= BYTE_STEP;
    unit += 1;
  }
  return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${BYTE_UNITS[unit]}`;
};

export const formatPercent = (ratio: number): string => `${Math.round(ratio * 100)}%`;

// Cuts `value` to `limit` characters, appending «…» when anything was removed.
// Trailing whitespace is dropped first, so a cut landing on a space does not
// read as «Word …». Returns the input untouched when it already fits.
export const truncateText = (value: string, limit: number = NAME_LIMIT): string => {
  if (limit <= 0) return ELLIPSIS;
  if (value.length <= limit) return value;
  return `${value.slice(0, limit).trimEnd()}${ELLIPSIS}`;
};


// #endregion
