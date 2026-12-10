// Pomodoro's site blocking: which sites, and which timers are running. Used by the page and the background script.
export const DEFAULT_SITES = 'youtube.com, instagram.com, facebook.com, x.com, reddit.com, netflix.com';

/** "https://www.YouTube.com/feed, reddit.com" → ['youtube.com', 'reddit.com'] (anything that isn't a site is dropped). */
export const siteList = (text) => [...new Set(String(text ?? '').toLowerCase().split(/[\s,;]+/)
  .map((s) => s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').replace(/[/:?#].*$/, ''))
  .filter((s) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(s)))];

/** Every Pomodoro widget (in any mode) whose timer is running and not over yet. */
export const runningTimers = (state, now = Date.now()) => (state?.profiles || []).flatMap((p) => p.widgets || [])
  .filter((w) => w.type === 'pomodoro' && w.data?.run?.running && w.data.run.endsAt > now);
export const blockingTimers = (state) => runningTimers(state).filter((w) => w.data.block && w.data.run.phase === 'focus');
