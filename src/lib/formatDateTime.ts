/** App-wide locale helper: 'uk' → uk-UA, everything else → en-GB (24h). */
export const localeFor = (lang: string): string => (lang === 'uk' ? 'uk-UA' : 'en-GB');

/** "14:30" — always 24h regardless of UI language (no AM/PM). */
export const formatTime24 = (date: Date, lang: string): string =>
  date.toLocaleTimeString(localeFor(lang), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

/** "12 Aug 2026, 14:30" — date + 24h time, no AM/PM. */
export const formatDateTime24 = (date: Date, lang: string): string =>
  date.toLocaleString(localeFor(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

/** Parses ISO strings safely for display helpers (returns null on garbage). */
export const parseDisplayDate = (iso: string): Date | null => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Normalizes any user input to "HH:mm" (24h).
 * Native `<input type="time">` already returns 24h values — this additionally
 * handles manual typing like "2:30 pm", "2.30", "14:30:00".
 */
export const normalizeTime24 = (raw: string): string | undefined => {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // "HH:mm[:ss]" — keep only hours + minutes.
  const plain = trimmed.replace('.', ':').slice(0, 5);
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(plain)) return plain;
  // Fallback: "h:mm AM/PM" typed manually.
  const ampm = trimmed.match(/^(\d{1,2})[:.](\d{2})(?:\s*([AP])\.?M\.?)?$/i);
  if (!ampm) return undefined;
  let hours = Number(ampm[1]);
  const minutes = Number(ampm[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59) return undefined;
  const suffix = ampm[3]?.toUpperCase();
  if (suffix) {
    if (hours < 1 || hours > 12) return undefined;
    if (suffix === 'P' && hours !== 12) hours += 12;
    if (suffix === 'A' && hours === 12) hours = 0;
  }
  if (hours > 23) return undefined;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};
