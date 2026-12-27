// Highlights: text saved from any page with a link back to that exact spot.
// The link uses a text fragment (#:~:text=…), so Chrome itself finds, scrolls to and marks the passage.
import * as store from './store.js';

const KEY = 'highlights'; // { list: [{ id, text, url, title, at }] }, newest first
let list = [], loading = null;
const drawers = new Set();
const load = () => (loading ??= store.get(KEY).then((r) => { list = r[KEY]?.list || []; }));
store.onChange?.((changes) => {
  if (!changes[KEY]) return;
  list = changes[KEY].newValue?.list || [];
  for (const fn of [...drawers]) fn();
});
const edit = (fn) => navigator.locks.request(KEY, async () => {
  const was = (await store.get(KEY))[KEY]?.list || [];
  await store.set({ [KEY]: { list: fn(was) } });
});

/** The page's address, pointing at this text. A long passage is found by its first and last words. */
export function textLink(url, text) {
  const code = (s) => encodeURIComponent(s).replace(/-/g, '%2D'); // a bare - or , means something here
  const lines = text.split(/\n+/).map((l) => l.trim().split(/\s+/).filter(Boolean)).filter((l) => l.length);
  if (!lines.length) return url;
  const exact = lines.length === 1 && lines[0].length <= 12;
  const part = exact ? code(lines[0].join(' ')) : `${code(lines[0].slice(0, 5).join(' '))},${code(lines.at(-1).slice(-5).join(' '))}`;
  const page = url.replace(/:~:.*$/, '');
  return `${page}${page.includes('#') ? '' : '#'}:~:text=${part}`;
}

export const addHighlight = ({ text, url, title }) => edit((was) => (was.some((h) => h.url === url && h.text === text) ? was
  : [{ id: crypto.randomUUID(), text: text.slice(0, 5000), url, title: (title || '').slice(0, 200), at: Date.now() }, ...was]));

/** A backup's highlights and the ones here, each once, newest first. */
export const combineHighlights = (backup, here) => [...here, ...(backup || []).filter((h) => ['id', 'text', 'url'].every((k) => typeof h?.[k] === 'string')
  && /^https?:/.test(h.url) && !here.some((x) => x.id === h.id))].sort((a, b) => (b.at || 0) - (a.at || 0));

export const loadHighlights = load;
export const findHighlights = (words) => list.filter((h) => { const all = `${h.text}\n${h.title}\n${h.url}`.toLowerCase(); return words.every((w) => all.includes(w)); });
export const siteOf = (h) => { try { return new URL(h.url).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const openHighlight = (h) => window.open(textLink(h.url, h.text), '_blank', 'noopener');

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14.5l-2 2V19h3l1.5-1.5M9 14.5l3.5 3.5 7.3-7.3a1.7 1.7 0 0 0 0-2.4l-1.1-1.1a1.7 1.7 0 0 0-2.4 0zM4 21.5h16"/></svg>';

/** Search box and list, for the widget and the side panel. undo(text, putBack) offers to take a delete back. */
export function mountHighlights(el, undo) {
  el.innerHTML = '<div class="hl"><input type="search" class="hl-find" placeholder="Search highlights" aria-label="Search highlights"><ul class="hl-list"></ul><p class="hl-empty" role="status"></p></div>';
  const find = el.querySelector('.hl-find'), ul = el.querySelector('.hl-list'), empty = el.querySelector('.hl-empty');
  function draw() {
    if (!el.isConnected) return drawers.delete(draw);
    const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), shown = findHighlights(words);
    find.hidden = !list.length;
    empty.hidden = !!shown.length;
    empty.textContent = list.length ? 'No highlights with those words.' : 'Select text on any page, right-click it and choose Highlight.';
    ul.replaceChildren(...shown.slice(0, 200).map((h) => {
      const li = document.createElement('li');
      li.innerHTML = '<a target="_blank" rel="noopener"><q></q><small></small></a><button type="button" class="hl-del">×</button>';
      const a = li.querySelector('a');
      a.href = /^https?:/.test(h.url) ? textLink(h.url, h.text) : '#';
      a.title = `${h.title}\nOpens the page at this text`;
      li.querySelector('q').textContent = h.text;
      li.querySelector('small').textContent = `${siteOf(h)} · ${new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
      const del = li.querySelector('.hl-del');
      del.setAttribute('aria-label', `Delete highlight from ${siteOf(h)}`);
      del.addEventListener('click', () => {
        edit((was) => was.filter((x) => x.id !== h.id));
        undo('Highlight deleted', () => edit((was) => combineHighlights([h], was)));
      });
      return li;
    }));
  }
  find.addEventListener('input', draw);
  drawers.add(draw);
  load().then(draw);
}

export const highlightWidgets = {
  highlights: {
    name: 'Highlights',
    description: 'Text you highlighted on any page, with a link back to the exact spot.',
    icon: ICON,
    hideName: true,
    size: '2x4',
    sizes: ['2x4', '4x2', '4x4'],
    create: () => ({}),
    mount: (body, w, api) => mountHighlights(body, api.undo),
  },
};
