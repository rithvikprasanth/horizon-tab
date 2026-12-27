// Runs without a new tab open: says when a Pomodoro session ends, blocks sites during focus,
// reminds you once a day about tasks that are due, saves from the right-click menu, reads attendance,
// and plays focus sounds.
// It only reads the timers; the new tab page moves them on to the next phase.
import { runningTimers, blockingTimers, siteList, DEFAULT_SITES } from './focus.js';
import { dueTasks, reminderAt, reminderText, clipOf } from './tasks.js';
import { addNote } from './notes.js';
import { addHighlight } from './highlights.js';
import { PORTAL, pageTables, readAttendance } from './attendance.js';

const RULE = 1;
const STALE = 5 * 60 * 1000; // don't announce a session that ended while the browser was closed
let queue = Promise.resolve(); // one at a time, so an older state never lands after a newer one
const run = (fn) => { queue = queue.then(fn).catch((e) => console.debug('[Horizon Tab]', e)); return queue; };
const readState = async () => (await chrome.storage.local.get('state')).state;

async function apply(state) {
  const timers = runningTimers(state);
  await followFocus(timers.some((w) => w.data.run.phase === 'focus'));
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
  // The next daily reminder: later today, or tomorrow.
  const now = new Date(), today = reminderAt(state, now);
  if (today) await chrome.alarms.create('tasks', { when: today > now ? today : reminderAt(state, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)) });
  else await chrome.alarms.clear('tasks');
}

// Focus sounds. What's playing is kept in session storage, so a sound never starts by itself with the browser.
const getSound = async () => (await chrome.storage.session.get('sound')).sound || {};
const PREFS = 'sound:prefs';
// Only a session starting or ending counts: a sound you stopped yourself stays off.
async function followFocus(focusing) {
  const sound = await getSound();
  if (!!sound.focusing === focusing) return;
  const { [PREFS]: prefs } = await chrome.storage.local.get(PREFS);
  const next = { ...sound, focusing };
  if (focusing && prefs?.follow && !sound.on) next.on = next.byTimer = true;
  if (!focusing && sound.byTimer) next.on = next.byTimer = false;
  await chrome.storage.session.set({ sound: next });
}
async function playSound() {
  if (!chrome.offscreen) return; // an update's files are here, but Chrome hasn't reloaded the extension yet
  const { on } = await getSound(), open = await chrome.offscreen.hasDocument();
  if (!on) {
    if (open) { await chrome.runtime.sendMessage({ sound: null }).catch(() => {}); await chrome.offscreen.closeDocument(); }
    return;
  }
  if (!open) await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Plays the focus sound you chose while you work in other tabs.' });
  const { [PREFS]: prefs } = await chrome.storage.local.get(PREFS);
  await chrome.runtime.sendMessage({ sound: { kind: 'rain', volume: 50, ...prefs } });
}
chrome.storage.onChanged.addListener((changes, area) => {
  if ((area === 'session' && changes.sound) || (area === 'local' && changes[PREFS])) run(playSound);
});
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (typeof msg?.playSound !== 'boolean' || sender.id !== chrome.runtime.id) return;
  run(async () => chrome.storage.session.set({ sound: { ...await getSound(), on: msg.playSound, byTimer: false } }));
});

// Once a day, at its time or when the browser next starts. A day with nothing due counts as done,
// so a task you add later for today doesn't pop up straight away.
async function remind(state) {
  const at = reminderAt(state), { 'remind:last': last = 0 } = await chrome.storage.local.get('remind:last');
  if (!at || Date.now() < at || last >= at) return;
  await chrome.storage.local.set({ 'remind:last': Date.now() });
  const text = reminderText(dueTasks(state));
  if (text) await chrome.notifications.create('tasks', { type: 'basic', iconUrl: chrome.runtime.getURL('assets/icon128.png'), ...text });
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
  if (alarm.name === 'tasks') await remind(state);
  const w = pomodoros(state).find((x) => 'pomo:' + x.id === alarm.name);
  if (w?.data?.run?.running && w.data.run.endsAt <= Date.now()) await announce(w);
  await apply(state);
}));
const refresh = () => run(async () => { const state = await readState(); await remind(state); await apply(state); });
chrome.runtime.onStartup.addListener(refresh);
chrome.runtime.onInstalled.addListener(refresh);
chrome.notifications.onClicked.addListener((id) => { chrome.notifications.clear(id); chrome.tabs.create({}); });

// Gmail's inbox feed for js/google-widget.js. Only for this extension's own pages.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!Number.isInteger(msg?.gmailFeed) || !sender.url?.startsWith(chrome.runtime.getURL(''))) return;
  // Don't follow a redirect to Google's sign-in page. That is what pops the account chooser in the Chrome menu.
  fetch(`https://mail.google.com/mail/u/${msg.gmailFeed}/feed/atom`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(8000) })
    .then(async (r) => reply({ xml: r.ok ? await r.text() : '' }))
    .catch((e) => reply({ error: String(e) }));
  return true; // answers later
});

// Right-click on any page: add it to your To-do list or Notes.
// Tasks wait in 'inbox' for a new tab page to take them in (takeInbox in js/app.js). Writing them into
// 'state' from here could be undone by an open page saving its own copy.
chrome.runtime.onInstalled.addListener(() => chrome.contextMenus?.removeAll(() => {
  for (const [id, title] of [['todo', 'Add to To-do'], ['note', 'Save to Notes']]) {
    chrome.contextMenus.create({ id, title, contexts: ['page', 'selection', 'link'], documentUrlPatterns: ['http://*/*', 'https://*/*'] });
  }
  chrome.contextMenus.create({ id: 'highlight', title: 'Highlight', contexts: ['selection'], documentUrlPatterns: ['http://*/*', 'https://*/*'] });
  if (chrome.sidePanel) {
    chrome.contextMenus.create({ id: 'summary', title: 'Summarise this page', contexts: ['page', 'selection'], documentUrlPatterns: ['http://*/*', 'https://*/*'] });
    chrome.contextMenus.create({ id: 'panel', title: 'Open side panel', contexts: ['page', 'selection', 'link'] });
  }
  portalMenu();
}));
chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'panel' || info.menuItemId === 'summary') {
    const opened = chrome.sidePanel.open({ windowId: tab.windowId }); // first: Chrome only allows it straight after the click
    if (info.menuItemId === 'summary') await chrome.storage.session.set({ 'panel:go': Date.now() });
    return opened;
  }
  if (info.menuItemId === 'attendance') return grabAttendance(tab);
  if (info.menuItemId === 'highlight') return grabHighlight(tab, info.frameId, info.selectionText);
  const { task, note } = clipOf(info, tab?.title);
  if (info.menuItemId === 'note') await addNote(note.title, note.body);
  else {
    await navigator.locks.request('inbox', async () => {
      const { inbox = [] } = await chrome.storage.local.get('inbox');
      await chrome.storage.local.set({ inbox: [...inbox, task] });
    });
  }
  await chrome.notifications.create('saved', {
    type: 'basic', silent: true, iconUrl: chrome.runtime.getURL('assets/icon128.png'),
    title: info.menuItemId === 'note' ? 'Saved to Notes' : 'Added to To-do', message: task.text,
  });
});

// The toolbar button opens the side panel.
chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

// Highlight the selected text: mark it on the page and keep it with a link back.
chrome.commands?.onCommand.addListener((command, tab) => { if (command === 'highlight' && tab) grabHighlight(tab); });
// Runs in the page. The mark is only painted on: nothing in the page is changed, and it's gone on reload.
function markSelection() {
  const s = getSelection(), text = s.toString().trim();
  if (!text) return '';
  if (s.rangeCount && globalThis.Highlight) {
    if (!CSS.highlights.has('horizon-tab')) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync('::highlight(horizon-tab) { background: #ffe27a; color: #14181b; }');
      document.adoptedStyleSheets.push(sheet);
      CSS.highlights.set('horizon-tab', new Highlight());
    }
    CSS.highlights.get('horizon-tab').add(s.getRangeAt(0).cloneRange());
    s.removeAllRanges();
  }
  return text;
}
async function grabHighlight(tab, frameId, picked = '') {
  const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, ...(frameId === undefined ? { allFrames: true } : { frameIds: [frameId] }) }, func: markSelection }).catch(() => []);
  const text = frames.map((f) => f.result).find(Boolean) || picked.trim(); // the menu's own copy when the page can't be read
  const ok = text && /^https?:/.test(tab.url || '');
  if (ok) await addHighlight({ text, url: tab.url, title: tab.title });
  await chrome.notifications.create('saved', {
    type: 'basic', silent: true, iconUrl: chrome.runtime.getURL('assets/icon128.png'),
    title: ok ? 'Highlight saved' : 'Nothing to highlight', message: ok ? text.replace(/\s+/g, ' ').slice(0, 120) : 'Select some text on a web page first.',
  });
}

// Attendance (js/attendance-widget.js). The new tab page asks for the portal's page here, so a
// portal that wants a browser login doesn't open one on every new tab.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!/^https?:\/\//i.test(msg?.portalPage) || !sender.url?.startsWith(chrome.runtime.getURL(''))) return;
  fetch(msg.portalPage, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(20000) })
    .then(async (r) => {
      if (r.status >= 500) throw new Error(String(r.status));
      const path = (u) => { const { host, pathname } = new URL(u); return host + pathname; };
      reply({ html: await r.text(), moved: r.status === 401 || r.status === 403 || path(r.url) !== path(msg.portalPage) });
    })
    .catch((e) => reply({ error: String(e) }));
  return true; // answers later
});

// "Read attendance" in the right-click menu, only on the portal you connected.
async function portalMenu() {
  const { [PORTAL]: portal } = await chrome.storage.local.get(PORTAL);
  chrome.contextMenus.remove('attendance', () => {
    void chrome.runtime.lastError; // wasn't there
    if (portal) chrome.contextMenus.create({ id: 'attendance', title: 'Read attendance', contexts: ['page', 'frame', 'selection', 'link'], documentUrlPatterns: [`*://${new URL(portal.url).hostname}/*`] }, () => void chrome.runtime.lastError);
  });
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[PORTAL] && changes[PORTAL].oldValue?.url !== changes[PORTAL].newValue?.url) portalMenu();
});
async function grabAttendance(tab) {
  const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: pageTables }).catch(() => []);
  const best = frames.map(({ result }) => ({ url: result?.url, rows: readAttendance(result?.tables || []) })).reduce((a, b) => (b.rows.length > a.rows.length ? b : a), { rows: [] });
  if (best.rows.length) {
    await navigator.locks.request('attendance', async () => {
      const { [PORTAL]: now } = await chrome.storage.local.get(PORTAL);
      const page = /^https?:/.test(best.url) ? best.url : tab.url;
      if (now) await chrome.storage.local.set({ [PORTAL]: { ...now, page, rows: best.rows, at: Date.now(), state: '' } });
    });
  }
  const n = best.rows.length;
  await chrome.notifications.create('saved', {
    type: 'basic', silent: true, iconUrl: chrome.runtime.getURL('assets/icon128.png'),
    title: n ? 'Attendance updated' : 'No attendance table found',
    message: n ? `${n} subject${n === 1 ? '' : 's'} read from this page.` : 'Open the page that lists your classes for each subject, then try again.',
  });
}
