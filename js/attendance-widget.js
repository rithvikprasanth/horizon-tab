// Attendance widget: your percentage per subject and how many classes you can miss.
//
// Works with any university portal: you give it the address of your attendance page, and it reads the
// table there with the sign-in you already have in this browser. It never sees your password. Where a
// page can't be read in the background (it needs clicks or builds itself with scripts), right-click it
// and choose "Read attendance" (js/background.js). Without a portal you can type the numbers in.
import * as store from './store.js';
import { note } from './quiet-errors.js';
import { inertHtml } from './icons.js';
import { PORTAL, pageTables, readAttendance, overall, percent, advice } from './attendance.js';

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5 2.5 9l9.5 4.5L21.5 9z"/><path d="M6.5 11v5c1.6 1.4 3.5 2 5.5 2s3.9-.6 5.5-2v-5M21.5 9v5.5"/></svg>';
const FRESH = 3 * 60 * 60 * 1000; // portal pages can be megabytes, so not on every new tab
const RETRY = 30 * 60 * 1000; // signed out or unreachable: leave the portal alone for a while

const getPortal = async () => (await store.get(PORTAL))[PORTAL];
const locked = (fn) => navigator.locks.request('attendance', fn);

/** Read the portal again if it's time (or force). The last numbers stay until new ones arrive. */
async function readPortal(force = false) {
  // Claimed before fetching, so several new tabs opened together ask the portal once.
  const p = await locked(async () => {
    const now = await getPortal();
    if (!now || (!force && (Date.now() - (now.at || 0) < FRESH || Date.now() - (now.tried || 0) < RETRY))) return null;
    await store.set({ [PORTAL]: { ...now, tried: Date.now() } });
    return now;
  });
  if (!p) return;
  const { html, moved, error } = await chrome.runtime.sendMessage({ portalPage: p.page || p.url });
  let got = { state: 'offline' };
  if (!error) {
    const doc = new DOMParser().parseFromString(inertHtml(html), 'text/html');
    const rows = readAttendance(pageTables(doc).tables);
    got = rows.length ? { rows, at: Date.now(), state: '' } : { state: moved || doc.querySelector('input[type="password" i]') ? 'out' : 'none' };
  }
  await locked(async () => {
    const now = await getPortal();
    if (now?.url === p.url && now.page === p.page) await store.set({ [PORTAL]: { ...now, ...got } }); // not disconnected or changed meanwhile
  });
}

const open = new Set(); // redraws of the widgets on this page
store.onChange((changes) => { if (changes[PORTAL]) for (const fn of [...open]) fn(); });

const shortName = (name) => name.replace(/^[A-Z0-9]*\d[A-Z0-9]*\s*[-–:]\s*(?=\S)/i, ''); // "25AB101 - PHYSICS" → "PHYSICS"
const pctText = (v) => (v === null ? '–' : `${Math.floor(v * 10) / 10}%`); // rounded down, so 74.96% never reads as 75%
function ago(at) {
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 48 * 60 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
}

export const attendanceWidgets = {
  attendance: {
    name: 'Attendance',
    description: 'Your attendance from your university’s portal, and how many classes you can miss.',
    icon: ICON,
    hideName: true,
    size: '4x4',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ target: 75, subjects: [] }),
    mount(body, w, api) {
      const d = w.data;
      body.innerHTML = `
        <div class="at">
          <div class="at-top"><b class="at-pct"></b><span class="at-say"><span class="at-advice"></span><small class="at-sum"></small></span></div>
          <ul class="at-list" aria-label="Attendance by subject"></ul>
          <div class="at-setup" hidden><p></p><button type="button" class="at-connect">Connect your portal</button><button type="button" class="at-plain at-hand">Enter by hand</button></div>
          <form class="at-add" hidden>
            <input name="name" required maxlength="60" placeholder="Subject" aria-label="Subject" autocomplete="off">
            <input name="present" required type="number" min="0" max="999" placeholder="Attended" aria-label="Classes attended">
            <input name="held" required type="number" min="0" max="999" placeholder="Held" aria-label="Classes held">
            <button type="submit">Add</button>
          </form>
          <div class="at-foot"><span class="at-when" role="status"></span><a class="at-link" target="_blank" rel="noopener"></a><button type="button" class="at-plain at-do"></button></div>
        </div>`;
      const $ = (s) => body.querySelector(s);
      const form = $('.at-add'), foot = $('.at-foot'), act = $('.at-do'), link = $('.at-link');
      let portal, adding = false, busy = false, signingIn = false;

      function row(r) {
        const li = document.createElement('li');
        const p = percent(r), say = r.held === undefined ? '' : advice(r, d.target);
        li.className = 'at-row' + (p !== null && p < d.target ? ' low' : '');
        li.title = r.name;
        li.innerHTML = '<span class="at-name"><b></b><small></small></span><span class="at-nums"><b></b><small></small></span>';
        const [name, sub, pct, tip] = li.querySelectorAll('b, small');
        name.textContent = shortName(r.name);
        sub.textContent = [r.type, r.held !== undefined && `${r.present}/${r.held}`].filter(Boolean).join(' · ');
        pct.textContent = pctText(p);
        tip.textContent = say;
        if (!portal) li.append(...hand(r));
        return li;
      }
      // Entered by hand: + attended, − missed, × remove.
      function hand(r) {
        const change = (text, fn) => () => {
          const before = { held: r.held, present: r.present };
          fn(); api.save(); draw();
          api.undo(text, (now) => Object.assign(now.subjects.find((x) => x.id === r.id) || {}, before));
        };
        return [
          ['+', `Attended ${r.name}`, change('Marked attended', () => { r.held++; r.present++; })],
          ['−', `Missed ${r.name}`, change('Marked missed', () => { r.held++; })],
          ['×', `Remove ${r.name}`, () => {
            const at = d.subjects.indexOf(r);
            d.subjects.splice(at, 1); api.save(); draw();
            api.undo('Subject removed', (now) => now.subjects.splice(at, 0, r));
          }],
        ].map(([text, label, run]) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'at-btn'; b.textContent = text; b.title = label;
          b.setAttribute('aria-label', label);
          b.addEventListener('click', run);
          return b;
        });
      }

      function draw() {
        const rows = (portal ? portal.rows || [] : d.subjects);
        const all = overall(rows), p = all && percent(all);
        $('.at-top').hidden = !all;
        if (all) {
          $('.at-pct').textContent = pctText(p);
          $('.at-advice').textContent = advice(all, d.target);
          $('.at-sum').textContent = `${all.present} of ${all.held} classes`;
        }
        $('.at').classList.toggle('low', !!all && p !== null && p < d.target);
        $('.at-list').replaceChildren(...[...rows].sort((a, b) => (percent(a) ?? 101) - (percent(b) ?? 101)).map(row)); // the ones to worry about first
        $('.at-list').hidden = !rows.length || adding;
        form.hidden = !adding;

        const state = portal?.state;
        const setup = !rows.length && !adding;
        $('.at-setup').hidden = !setup;
        $('.at-setup p').textContent = !portal ? 'See where you stand and how many classes you can miss.'
          : busy ? 'Reading your portal…'
          : state === 'out' ? 'Sign in to your portal, then press Refresh.'
          : state === 'offline' ? 'Couldn’t reach your portal.'
          : 'No attendance table there yet. Open your attendance page, right-click it and choose “Read attendance”.';
        $('.at-connect').textContent = portal ? 'Change address' : 'Connect your portal';
        $('.at-connect').hidden = busy;
        $('.at-hand').hidden = !!portal;

        foot.hidden = setup && !portal;
        $('.at-when').textContent = !portal ? '' : busy ? 'Updating…' : portal.at ? `${state === 'out' ? 'Signed out · ' : state === 'offline' ? 'Offline · ' : 'Updated '}${ago(portal.at)}` : '';
        $('.at-when').title = state === 'none' && portal?.at ? 'This page can’t be read in the background. Right-click it and choose “Read attendance” to update.' : '';
        link.hidden = !portal;
        link.classList.toggle('out', state === 'out');
        link.href = portal ? (portal.page || portal.url) : '';
        link.textContent = state === 'out' ? 'Sign in' : 'Open portal';
        act.textContent = portal ? 'Refresh' : adding ? 'Cancel' : '+ Add subject';
        act.disabled = busy;
      }

      async function refresh(force) {
        portal = await getPortal();
        if (portal && (force || !portal.rows)) busy = true;
        draw();
        try { await readPortal(force); } catch (e) { note('attendance not readable right now', e); }
        busy = false;
        portal = await getPortal();
        draw();
      }
      const redraw = async () => { if (!body.isConnected) return open.delete(redraw); portal = await getPortal(); draw(); };
      open.add(redraw);

      const add = (on) => { adding = on; form.reset(); draw(); if (on) form.elements.name.focus(); };
      $('.at-connect').addEventListener('click', () => api.connect?.());
      link.addEventListener('click', () => { signingIn = portal?.state === 'out'; });
      $('.at-hand').addEventListener('click', () => add(true));
      act.addEventListener('click', () => (portal ? refresh(true) : add(!adding)));
      form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); add(false); } });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const { name, present, held } = form.elements;
        held.setCustomValidity(+held.value < +present.value ? 'This can’t be less than the classes you attended.' : '');
        if (!form.reportValidity()) return;
        d.subjects.push({ id: crypto.randomUUID(), name: name.value.trim(), type: '', present: +present.value, held: +held.value });
        api.save();
        add(true);
      });
      form.addEventListener('input', () => form.elements.held.setCustomValidity(''));

      refresh();
      const again = () => {
        if (!body.isConnected) { clearInterval(every); document.removeEventListener('visibilitychange', again); } else if (!document.hidden && !busy) { refresh(signingIn); signingIn = false; }
      };
      const every = setInterval(again, 10 * 60 * 1000);
      document.addEventListener('visibilitychange', again); // back from signing in
    },
    connect: {
      title: 'Connect your portal',
      async render(box, w, { done, close }) {
        const p = await getPortal();
        box.innerHTML = `
          <ol class="wcn-steps">
            <li>Sign in to your university’s website (UMS, ERP or student portal)</li>
            <li>Open the page that lists your attendance for each subject</li>
            <li>Copy its address and paste it here</li>
          </ol>
          <input class="w-input wcn-input" type="url" placeholder="https://ums.example.edu/attendance" aria-label="Attendance page address" spellcheck="false">
          <p class="wcn-hint">Horizon Tab reads this page with the sign-in you already have. It never sees your password, and your attendance stays on this computer.</p>
          <p class="wcn-hint">If that doesn’t find it, right-click your attendance page and choose <b>Read attendance</b>.</p>
          <div class="wcn-actions">
            ${p ? '<button type="button" class="btn danger-ghost wcn-off">Disconnect</button>' : ''}
            <span></span>
            <button type="button" class="btn ghost wcn-cancel">Cancel</button>
            <button type="button" class="btn primary wcn-go">${p ? 'Save' : 'Connect'}</button>
          </div>`;
        const input = box.querySelector('input'), hint = box.querySelector('.wcn-hint');
        input.value = p?.url || '';
        setTimeout(() => input.focus(), 50);
        const submit = async () => {
          const typed = input.value.trim();
          let url;
          try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : 'https://' + typed); } catch { /* not an address */ }
          if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) {
            hint.textContent = 'Paste the full address of the page, starting with https://';
            hint.classList.add('err');
            return;
          }
          url.username = url.password = ''; // never keep a login, even one pasted inside the address
          // the same address again keeps its numbers and looks afresh
          await locked(async () => { const now = await getPortal(); await store.set({ [PORTAL]: now?.url === url.href ? { ...now, at: 0, tried: 0 } : { url: url.href } }); });
          done();
        };
        box.querySelector('.wcn-go').addEventListener('click', submit);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        box.querySelector('.wcn-cancel').addEventListener('click', close);
        box.querySelector('.wcn-off')?.addEventListener('click', async () => { await locked(() => store.remove(PORTAL)); done(); });
      },
    },
    settings: (w) => [
      { label: 'Target', hint: 'The attendance your university asks for', stepper: { min: 50, max: 100, step: 5, unit: '%' }, get: () => w.data.target, set: (v) => { w.data.target = v; } },
    ],
  },
};
