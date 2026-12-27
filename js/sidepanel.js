// The side panel: Notes, To-do, Highlights and page summaries beside any website.
// Notes is the same app as on the new tab. Tasks belong to the new tab's setup ('state'), so each change
// is read, made and written under its lock; open tabs then pick it up.
import * as store from './store.js';
import { openNotes, addNote } from './notes.js';
import { taskLists, tick, remember, quickDate, schedule } from './tasks.js';
import { dayKey, dueLabel, setClock24 } from './timefmt.js';
import { mountHighlights } from './highlights.js';
import { aiState, summarise, AI_NEEDS } from './ai.js';

const $ = (s, el = document) => el.querySelector(s);
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
const uid = () => Math.random().toString(36).slice(2, 10);

const toast = $('.sd-toast');
let toastTimer, takeBack;
function offerUndo(text, back) {
  $('span', toast).textContent = text;
  takeBack = back;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
}
$('button', toast).addEventListener('click', () => { toast.hidden = true; takeBack?.(); });

/* ---------- to-do ---------- */
const readState = async () => (await store.get('state')).state;
let listId = null;
const findList = (state) => { const all = taskLists(state); return all.find(({ widget }) => widget.id === listId) || all[0]; };
/** Change the chosen list: change(data) runs on what's saved now. */
const editList = (change, id = listId) => navigator.locks.request('state', async () => {
  const state = await readState(), list = taskLists(state).find(({ widget }) => widget.id === id);
  if (!list) return;
  const result = change(list.widget.data);
  await store.set({ state });
  return result;
});

const todo = $('#todo');
todo.innerHTML = '<select aria-label="List" hidden></select><ul class="sd-list" aria-label="Tasks"></ul><form class="sd-add"><input type="text" maxlength="120" placeholder="New task" aria-label="New task"><small role="status"></small></form>';
const pick = $('select', todo), tasks = $('ul', todo), form = $('form', todo), field = $('input', form), hint = $('small', form);
pick.addEventListener('change', () => { listId = pick.value; drawTodo(); });
async function drawTodo() {
  const state = await readState(), all = taskLists(state), now = findList(state);
  setClock24(state?.settings?.clock24);
  listId = now?.widget.id || null;
  pick.hidden = all.length < 2;
  pick.replaceChildren(...all.map(({ mode, widget }) => new Option(`${widget.data.title || 'To-do'} · ${mode.name}`, widget.id, false, widget.id === listId)));
  const items = [...(now?.widget.data.items || [])].sort((a, b) => !!a.done - !!b.done || !!b.star - !!a.star);
  if (!items.length) { tasks.replaceChildren(make('li', {}, make('small', { textContent: 'Nothing to do. Add a task below, like “Essay friday”.' }))); return; }
  const focused = document.activeElement?.id;
  tasks.replaceChildren(...items.map((it) => {
    const box = make('input', { type: 'checkbox', id: 't-' + it.id, checked: !!it.done });
    box.addEventListener('change', async () => {
      let back;
      const went = await editList((d) => { const own = d.items.find((x) => x.id === it.id); if (!own) return ''; back = remember(d, [own]); return tick(d, own); });
      const id = listId;
      if (went) offerUndo(went === 'moved' ? 'Done. It moved to its next date' : 'Task done', () => editList(back, id));
    });
    const label = make('label', { htmlFor: box.id, textContent: it.text });
    if (it.due) label.append(make('small', { className: !it.done && it.due < dayKey() ? 'late' : '', textContent: dueLabel(it.due) + (it.repeat ? ' ↻' : '') }));
    const li = make('li', { className: it.done ? 'done' : '' }, box, label);
    if (/^https?:/.test(it.url)) { const a = make('a', { href: it.url, target: '_blank', rel: 'noopener', textContent: '↗', title: it.url }); a.setAttribute('aria-label', 'Open its page'); li.append(a); }
    return li;
  }));
  if (focused?.startsWith('t-')) document.getElementById(focused)?.focus();
}
field.addEventListener('input', () => { const q = quickDate(field.value); hint.textContent = q ? `Due ${dueLabel(q.due)}${q.repeat ? `, repeats every ${q.repeat}` : ''}` : ''; });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const typed = field.value.trim();
  if (!typed) return;
  field.value = hint.textContent = '';
  const q = quickDate(typed), text = q?.text || typed;
  if (listId) return editList((d) => { const it = schedule({ id: uid(), text, done: false }, q?.due, q?.repeat); d.items = d.newOnTop ? [it, ...(d.items || [])] : [...(d.items || []), it]; });
  // No To-do list yet: a new tab makes one and takes this in, like a task saved by right-click.
  await navigator.locks.request('inbox', async () => { const { inbox = [] } = await store.get('inbox'); await store.set({ inbox: [...inbox, { text: typed }] }); });
  hint.textContent = 'Saved. It shows once you open a new tab.';
});

/* ---------- summary ---------- */
const page = $('#page');
const pageText = () => {
  const picked = getSelection().toString().trim(), main = document.querySelector('article, main, [role="main"]');
  const text = picked.length > 200 ? picked : (main?.innerText.length > 500 ? main : document.body).innerText;
  return { title: document.title, url: location.href, text: text.slice(0, 200000) };
};
let reading = false;
async function drawPage() {
  if (page.firstChild) return;
  const box = make('div', { className: 'sd-page' }), state = await aiState('summary');
  page.replaceChildren(box);
  const about = make('p', { textContent: 'The main points of the page you’re on, written by the AI built into Chrome. The page isn’t sent anywhere.' });
  if (state === 'unavailable') return box.append(about, make('p', { textContent: `Chrome’s AI can’t run on this computer. ${AI_NEEDS}` }));
  const go = make('button', { type: 'button', className: 'sd-btn main', textContent: 'Summarise this page' }), say = make('p', {}), out = make('div', { className: 'sd-page' });
  say.setAttribute('role', 'status');
  go.addEventListener('click', () => readPage(go, say, out));
  box.append(about, make('div', { className: 'sd-row' }, go), say, out);
}
async function readPage(go, say, out) {
  if (reading) return;
  reading = go.disabled = true;
  out.replaceChildren();
  say.textContent = 'Reading the page…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [got] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: pageText }).catch(() => []);
    if (!got?.result) throw new Error('Chrome doesn’t let extensions read this page. Try it on a website.');
    const { title, url, text } = got.result;
    if (text.trim().length < 200) throw new Error('There isn’t enough text on this page to summarise.');
    const made = await summarise(text, (t) => { say.textContent = t; });
    if (!made) { say.textContent = ''; return; }
    const points = made.text.split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replaceAll('**', '').trim()).filter(Boolean);
    const keep = make('button', { type: 'button', className: 'sd-btn', textContent: 'Save to Notes' });
    keep.addEventListener('click', async () => { keep.disabled = true; await addNote(title.slice(0, 120), `${points.map((p) => '• ' + p).join('\n')}\n\n${url}`); keep.textContent = 'Saved'; });
    out.replaceChildren(make('h2', { textContent: title }), make('ul', {}, ...points.map((p) => make('li', { textContent: p }))), make('div', { className: 'sd-row' }, keep));
    say.textContent = `${made.short ? 'The page was too long, so this covers the first part. ' : ''}AI can get things wrong, so check anything important.`;
  } catch (e) { say.textContent = e.message; } finally { reading = go.disabled = false; }
}

/* ---------- tabs ---------- */
const TABS = ['notes', 'todo', 'highlights', 'page'];
let notesOpen = false;
async function show(tab) {
  if (!TABS.includes(tab)) tab = 'notes';
  document.body.dataset.tab = tab;
  for (const b of document.querySelectorAll('.sd-tabs button')) { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); b.tabIndex = b.dataset.tab === tab ? 0 : -1; }
  for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== tab;
  store.set({ 'panel:tab': tab });
  if (tab === 'notes' && !notesOpen) { notesOpen = true; await openNotes(); }
  if (tab === 'todo') drawTodo();
  if (tab === 'highlights' && !$('#highlights').firstChild) mountHighlights($('#highlights'), offerUndo);
  if (tab === 'page') await drawPage();
}
$('.sd-tabs').addEventListener('click', (e) => { if (e.target.dataset.tab) show(e.target.dataset.tab); });
$('.sd-tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const next = TABS[(TABS.indexOf(document.body.dataset.tab) + step + TABS.length) % TABS.length];
  show(next); $(`.sd-tabs [data-tab="${next}"]`).focus();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) e.stopPropagation(); }, true); // Escape closes Notes on the new tab; here it stays
store.onChange((changes) => { if (changes.state && document.body.dataset.tab === 'todo') drawTodo(); });

// "Summarise this page" in the right-click menu opens the panel and leaves a request here.
const session = globalThis.chrome?.storage?.session;
async function takeRequest() {
  const { 'panel:go': go } = await session?.get('panel:go') ?? {};
  if (!go) return false;
  await session.remove('panel:go');
  if (Date.now() - go > 10000) return false;
  await show('page');
  $('#page .sd-btn.main')?.click();
  return true;
}
globalThis.chrome?.storage?.onChanged.addListener((changes, area) => { if (area === 'session' && changes['panel:go']?.newValue) takeRequest(); });
if (!await takeRequest()) show((await store.get('panel:tab'))['panel:tab']);
