// Market widget (added in Horizon Tab): Indian indices, stocks and mutual fund NAVs at a glance.
//
// How it works
//   Stocks and indices: Yahoo Finance's public chart endpoint (no key). One request per symbol
//     gives the last price, the previous close and today's 5-minute closes for the sparkline.
//     Symbols use Yahoo's spelling: ^NSEI (Nifty 50), ^BSESN (Sensex), RELIANCE.NS (NSE stock).
//     Type a plain name like "TCS" and ".NS" is added for you.
//   Mutual funds: mfapi.in (free, no key), which serves AMFI's daily NAVs by scheme code.
//     Type a fund's name and pick it from the list that appears.
//   Quotes are cached for 5 minutes (in localStorage) so opening many new tabs doesn't hammer either API,
//   and the widget refreshes itself every 5 minutes while it's on screen.
//   Nothing about you is sent: just the symbol or scheme code you added.

const TTL = 5 * 60 * 1000;
const YF = (sym) => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`;
const MF = (code) => `https://api.mfapi.in/mf/${encodeURIComponent(code)}`;
const MF_SEARCH = (q) => `https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`;

const DEFAULTS = [
  { kind: 'stock', id: '^NSEI', label: 'Nifty 50' },
  { kind: 'stock', id: '^BSESN', label: 'Sensex' },
  { kind: 'stock', id: '^NSEBANK', label: 'Bank Nifty' },
];

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 17.5l5-5.5 4 3.5 7-8"/><path d="M15 7.5h4.5V12"/></svg>';

const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- data ---------- */

function cached(key) {
  try { const hit = JSON.parse(localStorage.getItem('mkt:' + key)); if (hit && Date.now() - hit.at < TTL) return hit; } catch { /* no cache */ }
  return null;
}
function remember(key, q) {
  try { localStorage.setItem('mkt:' + key, JSON.stringify(q)); } catch { /* storage full: fine */ }
}

async function getJson(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally { clearTimeout(t); }
}

/** { price, prev, points[], at, name, currency } for a Yahoo symbol. Throws if Yahoo doesn't know it. */
async function stockQuote(sym, force = false) {
  const hit = !force && cached('s:' + sym);
  if (hit) return hit;
  const j = await getJson(YF(sym));
  const res = j?.chart?.result?.[0];
  const m = res?.meta;
  if (!m || typeof m.regularMarketPrice !== 'number') throw new Error('Unknown symbol');
  const points = (res.indicators?.quote?.[0]?.close || []).filter((x) => typeof x === 'number');
  const q = {
    at: Date.now(),
    price: m.regularMarketPrice,
    prev: m.chartPreviousClose ?? m.previousClose ?? points[0] ?? m.regularMarketPrice,
    points: thin(points, 60),
    time: (m.regularMarketTime || 0) * 1000,
    name: m.shortName || m.longName || sym,
    currency: m.currency || 'INR',
  };
  remember('s:' + sym, q);
  return q;
}

/** { price, prev, points[], time, name } for an mfapi.in scheme code. */
async function fundQuote(code, force = false) {
  const hit = !force && cached('f:' + code);
  if (hit) return hit;
  const j = await getJson(MF(code));
  const rows = j?.data;
  if (!Array.isArray(rows) || !rows.length) throw new Error('Unknown fund');
  const nav = (r) => parseFloat(r.nav);
  // mfapi dates are "dd-mm-yyyy", newest first. The sparkline is the last 30 NAVs, oldest first.
  const [dd, mm, yy] = String(rows[0].date).split('-').map(Number);
  const q = {
    at: Date.now(),
    price: nav(rows[0]),
    prev: rows[1] ? nav(rows[1]) : nav(rows[0]),
    points: rows.slice(0, 30).map(nav).reverse(),
    time: new Date(yy, mm - 1, dd).getTime(),
    name: j.meta?.scheme_name || String(code),
    currency: 'INR',
  };
  remember('f:' + code, q);
  return q;
}

const quoteOf = (it, force) => (it.kind === 'fund' ? fundQuote(it.id, force) : stockQuote(it.id, force));

/** Keep at most n points, evenly spaced, so a full trading day still draws a light sparkline. */
function thin(arr, n) {
  if (arr.length <= n) return arr;
  const step = (arr.length - 1) / (n - 1);
  return Array.from({ length: n }, (_, i) => arr[Math.round(i * step)]);
}

/** A typed symbol in Yahoo's spelling: "tcs" → "TCS.NS", "^nsei" and "INFY.BO" stay as they are. */
function normalise(raw) {
  const s = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!s) return '';
  return s.startsWith('^') || s.includes('.') || s.includes('=') ? s : s + '.NS';
}

/* ---------- drawing ---------- */

const inr = (v) => v.toLocaleString('en-IN', { maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 ? 0 : 2 });

function sparkline(points, up) {
  if (!points || points.length < 2) return '';
  const lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const W = 100, H = 30;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * W).toFixed(1)},${(H - ((p - lo) / span) * (H - 4) - 2).toFixed(1)}`).join(' ');
  return `<svg class="mk-spark ${up ? 'up' : 'down'}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}

/* ---------- widget ---------- */

export const marketWidgets = {
  market: {
    name: 'Market',
    description: 'Nifty, Sensex, your stocks and mutual fund NAVs, with today’s change.',
    icon: ICON,
    hideName: true,
    size: '4x2',
    sizes: ['2x2', '4x2', '4x4', '2x4'],
    create: () => ({ items: DEFAULTS.map((x) => ({ ...x, uid: uid() })), sparks: true }),
    mount(body, w, api) {
      const d = w.data;
      if (!Array.isArray(d.items)) d.items = DEFAULTS.map((x) => ({ ...x, uid: uid() }));
      body.innerHTML = `
        <div class="mk">
          <div class="mk-head"><span class="mk-title">Market</span><span class="mk-when"></span></div>
          <ul class="mk-list"></ul>
          <form class="mk-add" hidden>
            <input type="text" maxlength="60" placeholder="Stock (TCS, ^NSEI) or fund name" aria-label="Stock symbol or fund name" spellcheck="false" autocomplete="off">
            <div class="mk-results" role="listbox"></div>
          </form>
          <button type="button" class="mk-plus">+ Add</button>
        </div>`;
      const $ = (c) => body.querySelector(c);
      const list = $('.mk-list'), when = $('.mk-when'), form = $('.mk-add'), input = form.querySelector('input');
      const results = $('.mk-results'), plus = $('.mk-plus');
      const quotes = new Map(); // uid → quote | Error

      function row(it) {
        const li = document.createElement('li');
        li.className = 'mk-row';
        const q = quotes.get(it.uid);
        const label = it.label || (q && !(q instanceof Error) ? q.name : it.id);
        if (!q) {
          li.innerHTML = '<span class="mk-name"></span><span class="mk-price mk-dim">…</span>';
        } else if (q instanceof Error) {
          li.innerHTML = '<span class="mk-name"></span><span class="mk-price mk-dim">Unavailable</span>';
          li.title = 'Couldn’t load this one. It retries on the next refresh.';
        } else {
          const ch = q.price - q.prev, pct = q.prev ? (ch / q.prev) * 100 : 0, up = ch >= 0;
          li.innerHTML = `<span class="mk-name"></span>${d.sparks !== false ? sparkline(q.points, up) : ''}<span class="mk-nums"><span class="mk-price">${inr(q.price)}</span><span class="mk-ch ${up ? 'up' : 'down'}">${up ? '+' : ''}${pct.toFixed(2)}%</span></span>`;
          li.title = `${q.name}\n${it.kind === 'fund' ? 'NAV' : 'Price'} ₹${inr(q.price)} · ${up ? '+' : ''}${inr(ch)} (${up ? '+' : ''}${pct.toFixed(2)}%)\nas of ${new Date(q.time || q.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`;
        }
        const name = li.querySelector('.mk-name');
        name.textContent = label;
        if (it.kind === 'fund') name.classList.add('mk-fund');
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'mk-del'; del.textContent = '×'; del.setAttribute('aria-label', `Remove ${label}`);
        del.addEventListener('click', () => { d.items = d.items.filter((x) => x !== it); quotes.delete(it.uid); api.save(); draw(); });
        li.append(del);
        li.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          const url = it.kind === 'fund' ? `https://www.google.com/search?q=${encodeURIComponent((q && q.name) || label)}+NAV` : `https://finance.yahoo.com/quote/${encodeURIComponent(it.id)}`;
          window.open(url, '_blank', 'noopener');
        });
        return li;
      }
      function draw() {
        list.replaceChildren(...d.items.map(row));
        const times = [...quotes.values()].filter((q) => q && !(q instanceof Error)).map((q) => q.at);
        when.textContent = times.length ? new Date(Math.min(...times)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
        body.closest('.widget')?.classList.toggle('mk-empty', !d.items.length);
      }
      async function load(force = false) {
        await Promise.all(d.items.map(async (it) => {
          try { quotes.set(it.uid, await quoteOf(it, force)); } catch (e) { quotes.set(it.uid, e instanceof Error ? e : new Error(String(e))); }
        }));
        if (body.isConnected) draw();
      }

      /* adding: try it as a stock symbol first, otherwise search funds by name */
      function openForm(on) {
        form.hidden = !on; plus.hidden = on; results.replaceChildren();
        body.closest('.widget')?.classList.toggle('mk-adding', on);
        if (on) { input.value = ''; input.focus(); }
      }
      function add(item, q) {
        const it = { ...item, uid: uid() };
        d.items.push(it);
        if (q) quotes.set(it.uid, q);
        api.save(); openForm(false); draw();
      }
      function note(text) { results.innerHTML = '<div class="mk-note"></div>'; results.firstChild.textContent = text; }
      let searching = 0;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const raw = input.value.trim();
        if (!raw) return;
        const ticket = ++searching;
        note('Looking it up…');
        const looksLikeSymbol = /^[\^A-Za-z0-9.&=-]{1,20}$/.test(raw);
        if (looksLikeSymbol) {
          for (const sym of [...new Set([normalise(raw), raw.toUpperCase()])]) {
            try {
              const q = await stockQuote(sym, true);
              if (ticket !== searching) return;
              return add({ kind: 'stock', id: sym, label: sym.startsWith('^') ? q.name : sym.replace(/\.(NS|BO)$/, '') }, q);
            } catch { /* not a symbol: try the next spelling, then funds */ }
          }
        }
        try {
          const found = (await getJson(MF_SEARCH(raw))) || [];
          if (ticket !== searching) return;
          if (!found.length) return note('No stock or fund found. For stocks use the NSE symbol, like TCS or INFY.');
          results.replaceChildren(...found.slice(0, 6).map((f) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'mk-pick'; b.textContent = f.schemeName; b.title = f.schemeName;
            b.addEventListener('click', async () => {
              note('Adding…');
              try { const q = await fundQuote(f.schemeCode, true); add({ kind: 'fund', id: String(f.schemeCode), label: shortFund(f.schemeName) }, q); } catch { note('Couldn’t load that fund’s NAV. Try again in a moment.'); }
            });
            return b;
          }));
        } catch {
          if (ticket === searching) note('Couldn’t reach the market data right now. Check your connection.');
        }
      });
      form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openForm(false); } });
      plus.addEventListener('click', () => openForm(true));

      draw();
      load();
      const timer = setInterval(() => { if (!body.isConnected) return clearInterval(timer); if (!document.hidden) load(); }, TTL);
    },
    chips: (w) => [
      { label: 'Sparklines', title: 'A small chart of today (stocks) or the last 30 NAVs (funds)', get: () => w.data.sparks !== false, set: (v) => { w.data.sparks = v; } },
    ],
    settings: (w) => [
      {
        actions: [
          { label: 'Refresh', title: 'Fetch fresh prices now', run: () => { for (const it of w.data.items || []) { try { localStorage.removeItem('mkt:' + (it.kind === 'fund' ? 'f:' : 's:') + it.id); } catch { /* fine */ } } } },
          { label: 'Reset', title: 'Back to Nifty, Sensex and Bank Nifty', run: () => { w.data.items = DEFAULTS.map((x) => ({ ...x, uid: uid() })); } },
        ],
      },
    ],
  },
};

/** "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" → "Parag Parikh Flexi Cap (Direct)" */
export function shortFund(name) {
  const s = String(name);
  const direct = /direct/i.test(s) ? ' (Direct)' : /regular/i.test(s) ? ' (Regular)' : '';
  const base = s.split(/\s+-\s+/)[0].replace(/\s+Fund$/i, '').trim();
  return (base.length > 34 ? base.slice(0, 33) + '…' : base) + direct;
}

export const _test = { normalise, thin, sparkline };
