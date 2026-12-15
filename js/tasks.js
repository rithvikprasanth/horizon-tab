// To-do logic shared by the page and the background script: repeating, undo, what's due, and the daily reminder.
import { dayKey } from './timefmt.js';

/**
 * The first date after `after` for a task that repeats every 'day', 'week' or 'month'.
 * Counted from the date it was set to, so a monthly task on the 31st goes 28 Feb, then 31 Mar.
 */
export function nextDate(first, repeat, after) {
  const [y, m, d] = first.split('-').map(Number);
  for (let n = 1; ; n++) {
    const key = dayKey(repeat === 'month'
      ? new Date(y, m - 1 + n, Math.min(d, new Date(y, m + n, 0).getDate()))
      : new Date(y, m - 1, d + n * (repeat === 'week' ? 7 : 1)));
    if (key > after) return key;
  }
}

/**
 * Tick or untick a task. A repeating one moves to its next date instead, and a list that removes
 * finished tasks drops it. Returns 'moved' or 'removed' when that happened.
 */
export function tick(data, it, today = dayKey()) {
  if (it.repeat && it.due) {
    it.done = false;
    it.due = nextDate(it.from || it.due, it.repeat, it.due > today ? it.due : today);
    return 'moved';
  }
  it.done = !it.done;
  if (!it.done || (data.completed !== 'remove' && data.completed !== 'hide')) return '';
  data.items = data.items.filter((x) => x !== it);
  return 'removed';
}

/** Remember tasks before they change. Call the result with the list's data to put them back as they were. */
export function remember(data, items) {
  const was = items.map((it) => ({ it, at: data.items.indexOf(it), done: !!it.done, due: it.due }));
  return (now) => {
    now.items = now.items || [];
    for (const { it, at, done, due } of was) {
      const here = now.items.find((x) => x.id === it.id);
      Object.assign(here || it, { done, due });
      if (!here) now.items.splice(at, 0, it);
    }
  };
}

/** Every To-do list you can get to, with its mode: the current mode's first. */
export function taskLists(state) {
  const all = state?.profiles || [];
  const now = all.find((p) => p.id === state.activeProfile) || all[0];
  const shown = state?.settings?.modesOn === false ? [now] : [now, ...all.filter((p) => p !== now)];
  return shown.flatMap((p) => (p?.widgets || []).filter((w) => w.type === 'todo').map((w) => ({ mode: p, widget: w })));
}

/** Unfinished tasks due today or earlier, oldest first. */
export const dueTasks = (state, today = dayKey()) => taskLists(state).flatMap(({ widget }) => widget.data?.items || [])
  .filter((it) => it.due && !it.done && it.due <= today).sort((a, b) => a.due.localeCompare(b.due));

/** The time of the daily reminder, 'HH:MM', or '' when it's off. */
export const reminderTime = (state) => state?.settings?.taskReminder ?? '09:00';

/** When the reminder is on a given day (ms), or 0 when it's off. */
export function reminderAt(state, day = new Date()) {
  const [h, m] = reminderTime(state).split(':').map(Number);
  return Number.isInteger(h) && Number.isInteger(m) ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m).getTime() : 0;
}

const some = (n) => `${n} task${n === 1 ? '' : 's'}`;
/** What the reminder says, or null when nothing is due. */
export function reminderText(due, today = dayKey()) {
  if (!due.length) return null;
  const late = due.filter((it) => it.due < today).length, now = due.length - late;
  const names = due.slice(0, 3).map((it) => it.text).join(', ');
  return {
    title: !late ? `${some(now)} due today` : !now ? `${some(late)} overdue` : `${some(now)} due today, ${late} overdue`,
    message: names + (due.length > 3 ? ` and ${due.length - 3} more` : ''),
  };
}

/** What a right-click on a page saves: the selected text, the link, or the page itself. */
export function clipOf({ selectionText, linkUrl, pageUrl }, pageTitle) {
  const web = (u) => (/^https?:\/\//i.test(u || '') ? u : undefined);
  const picked = (selectionText || '').trim();
  const url = web(linkUrl) || web(pageUrl);
  const text = (picked || (web(linkUrl) ? linkUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : pageTitle) || url || '').replace(/\s+/g, ' ');
  return {
    task: { text: text.length > 120 ? text.slice(0, 119) + '…' : text, url },
    note: { title: (pageTitle || text).slice(0, 120), body: [picked, url].filter(Boolean).join('\n\n') },
  };
}
