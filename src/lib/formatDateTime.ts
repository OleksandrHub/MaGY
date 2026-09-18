// #region Constants

export const DateLocale = {
  Uk: 'uk-UA',
  En: 'en-GB',
} as const;

export const UK_LANGUAGE = 'uk';

const TIME_24: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

const DAY_MONTH: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const AMPM_PATTERN = /^(\d{1,2})[:.](\d{2})(?:\s*([AP])\.?M\.?)?$/i;

const TIME_INPUT_LENGTH = 5;

const NOON = 12;

const MAX_HOUR = 23;

const MAX_MINUTE = 59;

// #endregion

// #region Internal helpers

const isSameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();

const pad = (value: number): string => String(value).padStart(2, '0');

// #endregion

// #region Public API

export const localeFor = (lang: string): string =>
  lang === UK_LANGUAGE ? DateLocale.Uk : DateLocale.En;

export const formatTime24 = (date: Date, lang: string): string =>
  date.toLocaleTimeString(localeFor(lang), TIME_24);

export const formatDateTime24 = (date: Date, lang: string): string =>
  date.toLocaleString(localeFor(lang), { ...DAY_MONTH, year: 'numeric', ...TIME_24 });

export const formatChatTime = (iso: string, lang: string): string => {
  const date = new Date(iso);
  return date.toLocaleString(localeFor(lang), {
    ...TIME_24,
    ...(isSameDay(date, new Date()) ? {} : DAY_MONTH),
  });
};

export const parseDisplayDate = (iso: string): Date | null => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const normalizeTime24 = (raw: string): string | undefined => {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const plain = trimmed.replace('.', ':').slice(0, TIME_INPUT_LENGTH);
  if (TIME_PATTERN.test(plain)) return plain;

  const ampm = trimmed.match(AMPM_PATTERN);
  if (!ampm) return undefined;

  let hours = Number(ampm[1]);
  const minutes = Number(ampm[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > MAX_MINUTE) {
    return undefined;
  }

  const suffix = ampm[3]?.toUpperCase();
  if (suffix) {
    if (hours < 1 || hours > NOON) return undefined;
    if (suffix === 'P' && hours !== NOON) hours += NOON;
    if (suffix === 'A' && hours === NOON) hours = 0;
  }
  if (hours > MAX_HOUR) return undefined;

  return `${pad(hours)}:${pad(minutes)}`;
};

// #endregion
