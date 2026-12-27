// Search bar: one box for your apps, notes, tasks and the web.
// Typing shows what matches; Enter opens the top app, or searches with the
// chosen service. Notes and tasks never take Enter unless you pick one. Shift+Enter always searches. The chosen service is remembered.

export const ENGINES = [
  { id: 'google', ph: 'Search Google or jump to an app', name: 'Google', host: 'google.com', url: (q) => `https://www.google.com/search?q=${q}` },
  // fill: the site ignores a question in its link, so js/prompt-fill.js types it in on arrival.
  { id: 'claude', ph: 'Ask Claude anything or open an app', name: 'Claude', host: 'claude.ai', url: () => 'https://claude.ai/new', fill: true },
  { id: 'chatgpt', ph: 'Ask ChatGPT anything or open an app', name: 'ChatGPT', host: 'chatgpt.com', url: (q) => `https://chatgpt.com/?q=${q}` },
  { id: 'gemini', ph: 'Ask Gemini anything or open an app', name: 'Gemini', host: 'gemini.google.com', url: () => 'https://gemini.google.com/app', fill: true },
  { id: 'perplexity', ph: 'Ask Perplexity or open an app', name: 'Perplexity', host: 'perplexity.ai', url: (q) => `https://www.perplexity.ai/search?q=${q}` },
  { id: 'youtube', ph: 'Find a video or open an app', name: 'YouTube', host: 'youtube.com', url: (q) => `https://www.youtube.com/results?search_query=${q}` },
  { id: 'duckduckgo', ph: 'Search privately or jump to an app', name: 'DuckDuckGo', host: 'duckduckgo.com', url: (q) => `https://duckduckgo.com/?q=${q}` },
  { id: 'bing', ph: 'Search Bing or jump to an app', name: 'Bing', host: 'bing.com', url: (q) => `https://www.bing.com/search?q=${q}` },
  { id: 'yahoo', ph: 'Search Yahoo or jump to an app', name: 'Yahoo', host: 'yahoo.com', url: (q) => `https://search.yahoo.com/search?p=${q}` },
  { id: 'brave', ph: 'Search Brave or jump to an app', name: 'Brave Search', host: 'search.brave.com', url: (q) => `https://search.brave.com/search?q=${q}` },
  { id: 'wikipedia', ph: 'Look something up or open an app', name: 'Wikipedia', host: 'wikipedia.org', url: (q) => `https://en.wikipedia.org/w/index.php?search=${q}` },
  { id: 'maps', ph: 'Find a place or open an app', name: 'Google Maps', host: 'maps.google.com', url: (q) => `https://www.google.com/maps/search/${q}` },
  { id: 'amazon', ph: 'Shop Amazon or open an app', name: 'Amazon', host: 'amazon.in', url: (q) => `https://www.amazon.in/s?k=${q}` },
  { id: 'github', ph: 'Find code on GitHub or open an app', name: 'GitHub', host: 'github.com', url: (q) => `https://github.com/search?q=${q}` },
  { id: 'reddit', ph: 'Search Reddit or open an app', name: 'Reddit', host: 'reddit.com', url: (q) => `https://www.reddit.com/search/?q=${q}` },
];

const ICON = {
  search: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l4.5 4.5"/></g></svg>',
  chev: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7 10l5 5 5-5"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  highlight: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M9 14.5l-2 2V19h3l1.5-1.5M9 14.5l3.5 3.5 7.3-7.3a1.7 1.7 0 0 0 0-2.4l-1.1-1.1a1.7 1.7 0 0 0-2.4 0zM4 21.5h16"/></svg>',
  note: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M6 3.5h9l4 4V20a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 20zM9.5 12h6M9.5 16h4"/></svg>',
  task: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>',
  done: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM8.3 12.3l2.5 2.5 5-5.2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h13M13 6l6 6-6 6"/></svg>',
};

/** How well an app matches what's typed (0 = no match). */
function score(app, q) {
  const n = app.name.toLowerCase();
  if (!q) return 0;
  if (n === q) return 100;
  if (n.startsWith(q)) return 90 - (n.length - q.length) * 0.1;
  const words = n.split(/[\s\-_.]+/);
  if (words.some((w) => w.startsWith(q))) return 80;
  let host = '';
  try { host = new URL(app.url).hostname.replace(/^www\./, ''); } catch { /* ignore */ }
  if (host.startsWith(q)) return 72;
  if (n.includes(q)) return 60;
  if (words.map((w) => w[0]).join('').startsWith(q)) return 55;   // "pv" → Prime Video
  let i = 0;
  for (const ch of n) if (ch === q[i]) i++;
  return i === q.length ? 30 : 0;                                   // letters in order
}

export function createSearch({ root, getApps, iconFor, getEngine, setEngine, getOptions = () => ({}), getFound = () => [], onOpen = async () => {} }) {
  root.innerHTML = `
    <div class="sr-results" id="srResults" aria-live="polite">
      <div class="sr-label">Apps</div><div class="sr-apps" role="listbox" aria-label="Apps"></div>
      <div class="sr-label">Notes, tasks and highlights</div><div class="sr-found" role="listbox" aria-label="Notes and tasks"></div>
    </div>
    <div class="sr-menu" id="srMenu" role="listbox" aria-label="Search with"></div>
    <div class="sr-bar">
      <span class="sr-glass-icon">${ICON.search}</span><button type="button" class="sr-engine" aria-label="Choose where to search" aria-haspopup="listbox"><span class="sr-ename"></span><span class="sr-chev">${ICON.chev}</span></button>
      <input type="text" class="sr-input" placeholder="Search" spellcheck="false" autocomplete="off" aria-label="Search apps, notes, tasks and the web">
      <span class="sr-go" aria-hidden="true">${ICON.arrow}</span>
    </div>
    <div class="sr-hint"><div class="sr-hint-inner"></div></div>`;
  const bar = root.querySelector('.sr-bar');
  const input = root.querySelector('.sr-input');
  const engineBtn = root.querySelector('.sr-engine');
  const engineName = engineBtn.querySelector('.sr-ename');
  const menu = root.querySelector('.sr-menu');
  const results = root.querySelector('.sr-results');
  const appsBox = results.querySelector('.sr-apps'), foundBox = results.querySelector('.sr-found');
  const hint = root.querySelector('.sr-hint-inner');
  let matches = [], found = []; // apps, then notes and tasks: { kind, title, sub, open() }
  const count = () => matches.length + found.length;
  const first = () => (matches.length ? 0 : count()); // what Enter does until you pick something else
  let sel = 0;            // index in matches then found; count() = the "search" option
  let lastKey = '';

  const engine = () => ENGINES.find((e) => e.id === getEngine()) || ENGINES[0];

  function paintEngine() {
    const e = engine();
    engineName.textContent = e.name;
    engineBtn.title = `Searching with ${e.name}`;
    input.placeholder = root.classList.contains('open') ? e.ph : 'Search';
  }

  /* ---------- open / close with a liquid squish ---------- */
  // The placeholder changes while the bar morphs, so it's hidden until the shape settles.
  let phTimer;
  function hidePlaceholder() {
    root.classList.add('ph-wait');
    clearTimeout(phTimer);
    phTimer = setTimeout(() => root.classList.remove('ph-wait'), 380);
  }
  function open() {
    if (root.classList.contains('open')) return;
    hidePlaceholder();
    root.classList.add('open');
    bar.classList.remove('squish');
    void bar.offsetWidth;
    bar.classList.add('squish');
    paintEngine();
    onOpen().then(() => { if (input.value.trim()) update(); });
  }
  function close(force = false) {
    if (!force && input.value.trim()) return;
    hidePlaceholder();
    root.classList.remove('open', 'menu-open', 'has-results');
    if (force) input.value = '';
    matches = found = [];
    paintEngine();
    renderHint();
  }

  /* ---------- engine menu ---------- */
  function renderMenu() {
    menu.innerHTML = '';
    for (const e of ENGINES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sr-opt';
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', String(e.id === engine().id));
      b.innerHTML = `<span></span>${e.id === engine().id ? ICON.check : ''}`;
      b.querySelector('span').textContent = e.name;
      b.addEventListener('click', () => {
        setEngine(e.id);
        root.classList.remove('menu-open');
        paintEngine(); update();
        input.focus();
      });
      menu.append(b);
    }
  }
  engineBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const on = !root.classList.contains('menu-open');
    if (on) renderMenu();
    root.classList.toggle('menu-open', on);
    if (on) menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  });

  /* ---------- results ---------- */
  function update() {
    const q = input.value.trim().toLowerCase();
    const key = q, before = count();
    matches = q && getOptions().apps !== false ? getApps()
      .map((a) => ({ a, s: score(a, q) }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, 7)
      .map((x) => x.a) : [];
    found = q.length > 1 && getOptions().apps !== false ? getFound(q.split(/\s+/)) : [];
    if (key !== lastKey || count() !== before) sel = first();
    lastKey = key;
    root.classList.toggle('has-results', count() > 0);
    appsBox.hidden = appsBox.previousElementSibling.hidden = !matches.length;
    foundBox.hidden = foundBox.previousElementSibling.hidden = !found.length;
    foundBox.replaceChildren(...found.map((f, i) => {
      const b = document.createElement('button'), on = matches.length + i === sel;
      b.type = 'button';
      b.className = 'sr-row' + (on ? ' sel' : '');
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', String(on));
      b.innerHTML = `${ICON[f.kind]}<b></b><span></span>`;
      b.querySelector('b').textContent = f.title;
      b.querySelector('span').textContent = f.sub;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => pick(f));
      return b;
    }));
    const prev = new Map([...appsBox.children].map((el, i) => [el.dataset.url, { el, i }]));
    const next = matches.map((a, i) => {
      const had = prev.get(a.url);
      let b = had?.el;
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'option');
        b.dataset.url = a.url;
        b.innerHTML = '<img alt=""><span></span>';
        b.querySelector('img').src = iconFor(a);
        b.querySelector('span').textContent = a.name;
        b.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the box
        b.addEventListener('click', () => go(a.url));
        b.addEventListener('animationend', () => b.classList.remove('enter'));
      }
      const moved = !had || had.i !== i;
      const playing = !moved && b.classList.contains('enter');
      b.className = 'sr-app' + (i === sel ? ' sel' : '') + (playing ? ' enter' : '');
      if (moved) { b.style.setProperty('--i', had ? 0 : i); void b.offsetWidth; b.classList.add('enter'); }
      return b;
    });
    appsBox.replaceChildren(...next);
    renderHint();
  }

  function renderHint() {
    const q = input.value.trim();
    const e = engine();
    if (!q || getOptions().hints === false) { hint.innerHTML = ''; root.classList.remove('has-hint'); return; }
    root.classList.add('has-hint');
    const app = matches[sel] || found[sel - matches.length];
    hint.innerHTML = app
      ? `Press <kbd>Enter</kbd> to open <b></b><span class="sr-sep">·</span><kbd>Shift</kbd> <kbd>Enter</kbd> to search ${e.name}`
      : `Press <kbd>Enter</kbd> to search ${e.name}${count() ? '<span class="sr-sep">·</span><kbd>Tab</kbd> to pick a result' : ''}`;
    if (app) hint.querySelector('b').textContent = app.name || (app.title.length > 32 ? app.title.slice(0, 31) + '…' : app.title);
  }

  /* ---------- go ---------- */
  function pick(f) { close(true); input.blur(); f.open(); }
  function go(url) {
    if (getOptions().newTab) { window.open(url, '_blank', 'noopener'); close(true); input.blur(); } else location.assign(url);
  }
  async function search() {
    const q = input.value.trim();
    if (!q) return;
    const e = engine();
    if (e.fill) {
      // Hand the question to js/prompt-fill.js, which types it into the site's box and sends it.
      try { await chrome.storage.local.set({ 'ht:prompt': { host: e.host, text: q, at: Date.now() } }); }
      catch { try { await navigator.clipboard.writeText(q); } catch { /* neither: you'll have to paste */ } }
    }
    go(e.url(encodeURIComponent(q)));
  }

  input.addEventListener('focus', open);
  bar.addEventListener('click', () => input.focus());
  input.addEventListener('input', () => { root.classList.remove('menu-open'); update(); });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const app = matches[sel], item = found[sel - matches.length];
      if (ev.shiftKey || !(app || item)) search(); else if (app) go(app.url); else pick(item);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      if (root.classList.contains('menu-open')) { root.classList.remove('menu-open'); return; }
      close(true); input.blur();
    } else if (count()) {
      // Left and right only move between results at the end of the text, and left only once you've picked one.
      const end = input.selectionStart === input.value.length;
      const next = ev.key === 'ArrowDown' || (ev.key === 'Tab' && !ev.shiftKey) || (ev.key === 'ArrowRight' && end);
      const back = ev.key === 'ArrowUp' || (ev.key === 'Tab' && ev.shiftKey) || (ev.key === 'ArrowLeft' && end && sel !== first());
      if (!next && !back) return;
      ev.preventDefault();
      sel = (sel + (next ? 1 : count())) % (count() + 1);
      update();
    }
  });
  input.addEventListener('blur', () => setTimeout(() => {
    if (!root.contains(document.activeElement)) { root.classList.remove('menu-open'); close(); }
  }, 120));
  document.addEventListener('pointerdown', (e) => {
    if (!root.contains(e.target) && root.classList.contains('open')) { input.blur(); close(true); }
  });

  // Start typing anywhere on the page to search.
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open], .notes-overlay:not([hidden])') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === '/' || (getOptions().anywhere !== false && e.key.length === 1 && /\S/.test(e.key))) {
      if (e.key === '/') e.preventDefault();
      input.focus();
    }
  });

  paintEngine();
  return { refresh: () => { paintEngine(); if (root.classList.contains('open')) update(); } };
}
