export const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Parse a date string, treating timezone-naive ISO/datetime-local strings as IST (+05:30).
 */
export function parseIstDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const s = String(value).trim();
  if (!s) return null;

  let normalized = s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    normalized = `${s}T00:00:00+05:30`;
  } else if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) {
    const withT = s.replace(' ', 'T');
    const hasSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(withT);
    normalized = `${withT}${hasSeconds ? '' : ':00'}+05:30`;
  }

  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatIstDateTime(value, fallback = '—') {
  const d = parseIstDate(value);
  if (!d) return fallback;
  const formatted = d.toLocaleString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return `${formatted} IST`;
}

export function formatIstShortDate(value, fallback = '—') {
  const d = parseIstDate(value);
  if (!d) return fallback;
  return d.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short'
  });
}

export function formatIstTime(value, fallback = '—') {
  const d = parseIstDate(value);
  if (!d) return fallback;
  const formatted = d.toLocaleTimeString('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  return `${formatted} IST`;
}

/**
 * Convert a stored date/ISO string into `YYYY-MM-DDTHH:mm` in IST for <input type="datetime-local">.
 */
export function toIstDatetimeInput(value) {
  const d = parseIstDate(value);
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

/**
 * Convert an IST `YYYY-MM-DDTHH:mm` input string into a canonical UTC ISO string.
 */
export function fromIstDatetimeInput(localStr) {
  const d = parseIstDate(localStr);
  return d ? d.toISOString() : '';
}
