// One 12/24-hour choice for every time on the page: the clock, widgets, weather and Notes.
// 12-hour by default; Settings → Clock → "24-hour time" switches everything.
let h24 = false;
export const setClock24 = (v) => { h24 = !!v; };
export const use24 = () => h24;

/**
 * A time of day: "3:45 pm" or "15:45".
 * minutes: true (always), false (hour only: "3 pm" / "15"), or 'auto' (only when not :00).
 * tz: an IANA time zone, for clocks of other cities.
 */
export function fmtTime(date, { minutes = true, tz } = {}) {
  const d = date instanceof Date ? date : new Date(date);
  const showMin = minutes === 'auto' ? new Intl.DateTimeFormat('en-US', { timeZone: tz, minute: 'numeric' }).format(d) !== '0' : minutes;
  if (h24) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    const hh = parts.find((p) => p.type === 'hour').value, mm = parts.find((p) => p.type === 'minute').value;
    return showMin ? `${hh}:${mm}` : hh;
  }
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(d);
  const h = parts.find((p) => p.type === 'hour').value, m = parts.find((p) => p.type === 'minute').value;
  const ap = (parts.find((p) => p.type === 'dayPeriod')?.value || '').toLowerCase();
  return showMin ? `${h}:${m} ${ap}` : `${h} ${ap}`;
}

/** A date as '2026-12-31', in local time (what <input type="date"> uses). */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Days from today to a '2026-12-31' date; negative once it's past. */
export function daysTo(key, from = new Date()) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - new Date(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000);
}
export function dueLabel(key, from = new Date()) {
  const n = daysTo(key, from), [y, m, d] = key.split('-').map(Number);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
