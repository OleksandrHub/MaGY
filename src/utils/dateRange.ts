// #region Types

export interface DateRange {
  from: string;
  to: string;
}

// #endregion

// #region Constants

export const EMPTY_DATE_RANGE: DateRange = { from: '', to: '' };

// #endregion

// #region Public API

export const isDateRangeActive = (range: DateRange): boolean =>
  range.from !== '' || range.to !== '';

export const toDateInputValue = (iso: string): string => iso.slice(0, 10);

export const matchesDateRange = (iso: string, range: DateRange): boolean => {
  if (!isDateRangeActive(range)) return true;
  if (!iso) return false;
  const day = toDateInputValue(iso);
  if (range.from && day < range.from) return false;
  if (range.to && day > range.to) return false;
  return true;
};

// #endregion
