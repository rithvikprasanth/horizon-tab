// To-do logic shared by the page and the background script: repeating, undo, what's due, and the daily reminder.
import { dayKey, daysTo } from './timefmt.js';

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

// Tasks finished each day, { '2026-12-27': 3 }, for the weekly recap. Kept for 60 days.
function count(data, day, n) {
  if (!day) return; // finished before this was counted
  const log = { ...data.log, [day]: (data.log?.[day] || 0) + n };
  data.log = Object.fromEntries(Object.entries(log).filter(([d, x]) => x > 0 && (daysTo(day, asDate(d)) <= 60)));
}
const asDate = (key) => new Date(`${key}T12:00`);

/**
 * Tick or untick a task. A repeating one moves to its next date instead, and a list that removes
 * finished tasks drops it. Returns 'moved' or 'removed' when that happened.
 */
export function tick(data, it, today = dayKey()) {
  if (it.done && !(it.repeat && it.due)) { count(data, it.doneAt, -1); delete it.doneAt; } else { count(data, today, 1); it.doneAt = today; }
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

/** Set a task's date and repeat (either can be empty). */
export function schedule(it, due, repeat) {
  if (!due || !repeat) delete it.from;
  else if (!it.from || due !== it.due || repeat !== it.repeat) it.from = due; // the date its repeats count from
  it.due = due || undefined;
  it.repeat = (due && repeat) || undefined;
  if (it.repeat) it.done = false;
  return it;
}

/** Remember tasks before they change. Call the result with the list's data to put them back as they were. */
export function remember(data, items) {
  const was = items.map((it) => ({ it, at: data.items.indexOf(it), done: !!it.done, due: it.due, doneAt: it.doneAt }));
  return (now) => {
    now.items = now.items || [];
    for (const { it, at, done, due, doneAt } of was) {
      const here = now.items.find((x) => x.id === it.id), cur = here || it;
      if (cur.doneAt && (cur.doneAt !== doneAt || cur.due !== due)) count(now, cur.doneAt, -1); // it was a tick that's being undone
      Object.assign(cur, { done, due, doneAt });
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

// Dates typed at the end of a task: "Essay friday", "Pay rent monthly", "Call home every sunday".
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAY = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
// "fri" only after one of these words, so "Study for SAT" stays a task about the SAT
const SHORT_DAY = '(?:by|on|due|next|every)\\s+(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)';
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*';
const ORD = '(\\d{1,2})(?:st|nd|rd|th)?';
const AT_END = (p) => new RegExp(`\\s+(?:(?:by|on|due)\\s+)?(?:${p})$`, 'i');
const REPEAT_WORDS = [[/^(daily|every ?day)$/i, 'day'], [/^(weekly|every ?week)$/i, 'week'], [/^(monthly|every ?month)$/i, 'month']];

/** { text, due, repeat } with the date words taken off the end, or null when there are none. */
export function quickDate(typed, today = new Date()) {
  let text = typed.trim(), due = '', repeat = '', m;
  const day = (n) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
  const take = (re) => { m = re.exec(text); if (m) text = text.slice(0, m.index).trim(); return m; };
  for (let pass = 0; pass < 2; pass++) { // "every sunday", or a date and a repeat in either order
    if (!repeat && take(/\s+(daily|weekly|monthly|every ?(?:day|week|month))$/i)) repeat = REPEAT_WORDS.find(([re]) => re.test(m[1]))[1];
    else if (!repeat && !due && take(new RegExp(`\\s+every\\s+(?:${WEEKDAY}|(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat))$`, 'i'))) { repeat = 'week'; due = weekday(m[1] || m[2]); }
    else if (!due && take(AT_END('today|tonight'))) due = day(0);
    else if (!due && take(AT_END('tomorrow|tmrw?'))) due = day(1);
    else if (!due && take(AT_END(`(?:next\\s+|this\\s+)?${WEEKDAY}`))) due = weekday(m[1]);
    else if (!due && take(new RegExp(`\\s+${SHORT_DAY}$`, 'i'))) due = weekday(m[1]);
    else if (!due && take(AT_END('in\\s+(\\d{1,3})\\s+(day|week)s?'))) due = day(+m[1] * (m[2].toLowerCase() === 'week' ? 7 : 1));
    else if (!due && take(AT_END(`${ORD}\\s+${MONTH}|${MONTH}\\s+${ORD}`))) due = date(+(m[1] || m[4]), m[2] || m[3]);
  }
  function weekday(name) { return day((WEEKDAYS.indexOf(name.slice(0, 3).toLowerCase()) - today.getDay() + 7) % 7); } // today, or the next one
  function date(n, mon) {
    const mo = MONTHS.indexOf(mon.slice(0, 3).toLowerCase());
    let d = new Date(today.getFullYear(), mo, n);
    if (d.getMonth() !== mo) return ''; // 31 Feb
    if (dayKey(d) < day(0)) d = new Date(today.getFullYear() + 1, mo, n); // already gone this year
    return dayKey(d);
  }
  if (!text || (!due && !repeat)) return null; // "Tomorrow" alone is the task's name
  return { text, due: due || day(0), repeat };
}
