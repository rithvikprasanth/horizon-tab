// Pomodoro's site blocking (which sites, which timers are running) and its focus history. Used by the page and the background script.
import { dayKey } from './timefmt.js';
export const DEFAULT_SITES = 'youtube.com, instagram.com, facebook.com, x.com, reddit.com, netflix.com';

/** "https://www.YouTube.com/feed, reddit.com" → ['youtube.com', 'reddit.com'] (anything that isn't a site is dropped). */
export const siteList = (text) => [...new Set(String(text ?? '').toLowerCase().split(/[\s,;]+/)
  .map((s) => s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').replace(/[/:?#].*$/, ''))
  .filter((s) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(s)))];

/** Every Pomodoro widget (in any mode) whose timer is running and not over yet. */
export const runningTimers = (state, now = Date.now()) => (state?.profiles || []).flatMap((p) => p.widgets || [])
  .filter((w) => w.type === 'pomodoro' && w.data?.run?.running && w.data.run.endsAt > now);
export const blockingTimers = (state) => runningTimers(state).filter((w) => w.data.block && w.data.run.phase === 'focus');

const ago = (today, n) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n));
const KEEP = 120; // days of history

/** Focus minutes per day, { '2026-12-21': 50 }, with these minutes added to that day and old days dropped. */
export function logFocus(history, day, minutes, today = new Date()) {
  const cut = ago(today, KEEP);
  const out = Object.fromEntries(Object.entries(history || {}).filter(([d]) => d > cut));
  if (minutes > 0) out[day] = (out[day] || 0) + minutes;
  return out;
}
/** The last 7 days, oldest first: [['2026-12-15', 50], …]. */
export const lastWeek = (history, today = new Date()) => Array.from({ length: 7 }, (_, i) => { const d = ago(today, 6 - i); return [d, history?.[d] || 0]; });
/** Days in a row with some focus, up to today. Today only counts once you've focused, so it isn't 0 all morning. */
export function focusStreak(history, today = new Date()) {
  let i = history?.[ago(today, 0)] ? 0 : 1, n = 0;
  while (history?.[ago(today, i)]) { n++; i++; }
  return n;
}
/** 95 → "1h 35m", 40 → "40m". */
export const minutesText = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`);
