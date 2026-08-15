/** Перетворює Date у локальний рядок YYYY-MM-DD (без зсуву часового поясу). */
export const toDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Парсить рядок YYYY-MM-DD у локальну опівночі. */
export const parseDateString = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const todayDateString = (): string => toDateString(new Date());

export const formatDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatShortDateString = (value: string): string =>
  parseDateString(value).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
