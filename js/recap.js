// Weekly recap: the last 7 days (focus, tasks, habits) and what's due in the next 7. Worked out from what the widgets keep.
import { daysTo, dueLabel } from './timefmt.js';
import { lastWeek, minutesText } from './focus.js';
import { streakOf } from './fun-widgets.js';
import { taskLists } from './tasks.js';

/** { focus, before, tasks, streak: { name, days } | null, next: [{ title, due }] } — before is the week before's focus. */
export function weekRecap(state, today = new Date()) {
  const all = (state?.profiles || []).flatMap((p) => p.widgets || []), of = (type) => all.filter((w) => w.type === type);
  const total = (logs, end) => logs.reduce((n, log) => n + lastWeek(log, end).reduce((m, [, x]) => m + x, 0), 0);
  const weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
  const focus = of('pomodoro').map((w) => w.data?.history);
  const habits = of('habits').flatMap((w) => w.data?.habits || []).map((h) => ({ name: h.name, days: streakOf(h.done || {}) })).sort((a, b) => b.days - a.days);
  const soon = (key) => key && daysTo(key, today) > 0 && daysTo(key, today) <= 7;
  const next = [
    ...taskLists(state).flatMap(({ widget }) => widget.data?.items || []).filter((it) => !it.done && soon(it.due)).map((it) => ({ title: it.text, due: it.due })),
    ...of('countdown').flatMap((w) => w.data?.items || []).filter((it) => soon(it.date)).map((it) => ({ title: it.title, due: it.date })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  return { focus: total(focus, today), before: total(focus, weekAgo), tasks: total(of('todo').map((w) => w.data?.log), today), streak: habits[0]?.days > 1 ? habits[0] : null, next };
}

/** What the card says, leaving out anything there's nothing to say about: { stats: [[big, small]], next, more }. */
export function recapText({ focus, before, tasks, streak, next }) {
  const diff = focus - before;
  const change = before && Math.abs(diff) >= 5 ? ` · ${minutesText(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than the week before` : '';
  return {
    stats: [
      focus && [minutesText(focus), `focused${change}`],
      tasks && [String(tasks), tasks === 1 ? 'task finished' : 'tasks finished'],
      streak && [`${streak.days} days`, `best habit streak: ${streak.name}`],
    ].filter(Boolean),
    next: next.slice(0, 5), more: Math.max(0, next.length - 5),
  };
}

/** The card itself. onClose runs when it's closed by hand. */
export function recapCard(recap, onClose) {
  const { stats, next, more } = recapText(recap);
  const el = document.createElement('section');
  el.id = 'recapNote';
  el.className = 'upd-note recap';
  el.setAttribute('aria-label', 'Your week');
  el.innerHTML = '<div class="upd-top"><div class="upd-titles"><span class="upd-kicker">Weekly recap</span><b class="upd-title">Your week</b></div><button type="button" class="upd-x" aria-label="Close"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg></button></div><dl></dl><h3>Coming up</h3><ul></ul>';
  const add = (parent, tag, text) => { const x = document.createElement(tag); x.textContent = text; parent.append(x); return x; };
  const dl = el.querySelector('dl'), ul = el.querySelector('ul');
  for (const [big, small] of stats) { const row = add(dl, 'div', ''); add(row, 'dd', big); add(row, 'dt', small); }
  if (!stats.length) add(dl, 'dt', 'Nothing to count yet. Focus sessions, finished tasks and habits show here.');
  for (const it of next) { const li = add(ul, 'li', ''); add(li, 'span', it.title); add(li, 'time', dueLabel(it.due)); }
  if (more) add(ul, 'li', `and ${more} more`);
  if (!next.length) add(ul, 'li', 'Nothing due in the next 7 days.');
  el.querySelector('.upd-x').addEventListener('click', onClose);
  return el;
}
