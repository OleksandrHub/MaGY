// #region Constants

export const BYTE_UNITS = ['B', 'KB', 'MB', 'GB'] as const;

const BYTE_STEP = 1024;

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

// #endregion
