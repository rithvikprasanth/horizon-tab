// Runs without a new tab open: says when a Pomodoro session ends, and blocks sites during focus.
// It only reads the timers; the new tab page moves them on to the next phase.
import { runningTimers, blockingTimers, siteList, DEFAULT_SITES } from './focus.js';

const RULE = 1;
const STALE = 5 * 60 * 1000; // don't announce a session that ended while the browser was closed
let queue = Promise.resolve(); // one at a time, so an older state never lands after a newer one
const run = (fn) => { queue = queue.then(fn).catch((e) => console.debug('[Horizon Tab]', e)); return queue; };
const readState = async () => (await chrome.storage.local.get('state')).state;

async function apply(state) {
  const timers = runningTimers(state);
  const want = new Set(timers.map((w) => 'pomo:' + w.id));
  for (const a of await chrome.alarms.getAll()) if (a.name.startsWith('pomo:') && !want.has(a.name)) await chrome.alarms.clear(a.name);
  for (const w of timers) await chrome.alarms.create('pomo:' + w.id, { when: w.data.run.endsAt });
  const sites = [...new Set(blockingTimers(state).flatMap((w) => siteList(w.data.sites ?? DEFAULT_SITES)))];
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [RULE],
    addRules: sites.length ? [{
      id: RULE,
      action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: sites, resourceTypes: ['main_frame'] },
    }] : [],
  });
}

async function announce(w) {
  const { phase, endsAt } = w.data.run;
  if (w.data.notify === false || Date.now() - endsAt > STALE) return;
  const id = `pomo:${w.id}:${endsAt}`;
  // The page and the alarm can both notice the same ending.
  if ((await chrome.storage.session.get('announced')).announced === id) return;
  await chrome.storage.session.set({ announced: id });
  await chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('assets/icon128.png'),
    title: phase === 'focus' ? 'Focus session done' : 'Break’s over',
    message: phase === 'focus' ? 'Time for a break.' : 'Ready to focus again?',
  });
}

const pomodoros = (state) => (state?.profiles || []).flatMap((p) => p.widgets || []).filter((w) => w.type === 'pomodoro');

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.state) return;
  const { oldValue, newValue } = changes.state;
  run(async () => {
    await apply(newValue);
    // An open new tab page ended a session (it may be up to a second early).
    const now = pomodoros(newValue);
    for (const w of pomodoros(oldValue)) {
      const r = w.data?.run;
      if (!r?.running || r.endsAt > Date.now() + 1000) continue;
      const next = now.find((x) => x.id === w.id)?.data?.run;
      if (next && !(next.running && next.endsAt === r.endsAt)) await announce(w);
    }
  });
});
chrome.alarms.onAlarm.addListener((alarm) => run(async () => {
  const state = await readState();
  const w = pomodoros(state).find((x) => 'pomo:' + x.id === alarm.name);
  if (w?.data?.run?.running && w.data.run.endsAt <= Date.now()) await announce(w);
  await apply(state);
}));
const refresh = () => run(async () => apply(await readState()));
chrome.runtime.onStartup.addListener(refresh);
chrome.runtime.onInstalled.addListener(refresh);
chrome.notifications.onClicked.addListener((id) => { chrome.notifications.clear(id); chrome.tabs.create({}); });
