const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Parse a date string, treating timezone-naive ISO/datetime-local strings as IST (+05:30).
 */
function parseIstDate(value) {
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

function normalizeIstIso(value) {
  const d = parseIstDate(value);
  return d ? d.toISOString() : '';
}

function formatIstDateTime(value) {
  const d = parseIstDate(value);
  if (!d) return '';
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

function getIstDateKey(value) {
  const d = parseIstDate(value);
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

module.exports = {
  IST_TIMEZONE,
  parseIstDate,
  normalizeIstIso,
  formatIstDateTime,
  getIstDateKey
};
