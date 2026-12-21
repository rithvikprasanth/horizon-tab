// Run: node test/tasks.test.mjs
import assert from 'node:assert';
import { nextDate, tick, remember, taskLists, dueTasks, reminderAt, reminderText, clipOf, quickDate } from '../js/tasks.js';

// next dates: month ends don't drift, missed ones are skipped
assert.equal(nextDate('2027-01-31', 'month', '2027-01-31'), '2027-02-28');
assert.equal(nextDate('2027-01-31', 'month', '2027-02-28'), '2027-03-31');
assert.equal(nextDate('2028-01-31', 'month', '2028-01-31'), '2028-02-29');
assert.equal(nextDate('2026-12-31', 'day', '2026-12-31'), '2027-01-01');
assert.equal(nextDate('2026-12-01', 'day', '2026-12-15'), '2026-12-16');
assert.equal(nextDate('2026-12-07', 'week', '2026-12-15'), '2026-12-21');

const T = '2026-12-15';
const a = { id: 'a', text: 'A', done: false }, b = { id: 'b', text: 'B', done: false, due: '2026-12-10', repeat: 'day', from: '2026-12-10' }, c = { id: 'c', text: 'C', done: false };
const list = { items: [a, b, c] };
// overdue daily task goes to tomorrow; done early, it goes past its own date
let back = remember(list, [b]);
assert.equal(tick(list, b, T), 'moved');
assert.deepEqual([b.due, b.done], ['2026-12-16', false]);
tick(list, b, T);
assert.equal(b.due, '2026-12-17');
back(list);
assert.equal(b.due, '2026-12-10');
// plain tick, and a list that removes finished tasks
assert.equal(tick(list, a, T), ''); assert.equal(a.done, true);
tick(list, a, T); assert.equal(a.done, false);
list.completed = 'remove';
back = remember(list, [a, c]);
assert.equal(tick(list, a, T), 'removed'); tick(list, c, T);
assert.equal(list.items.map((x) => x.id).join(), 'b');
// undo works on a newer copy of the list (another tab saved meanwhile), in the old order, unticked
const fresh = structuredClone(list);
back(fresh);
assert.equal(fresh.items.map((x) => x.id + x.done).join(), 'afalse,bfalse,cfalse');
back(fresh); // twice does nothing more
assert.equal(fresh.items.length, 3);

// what's due, across modes; hidden modes don't count
const todo = (...items) => ({ type: 'todo', data: { items } });
const state = { activeProfile: 'work', settings: {}, profiles: [
  { id: 'chill', widgets: [todo({ id: '1', text: 'Late', due: '2026-12-01' }, { id: '2', text: 'Done', due: T, done: true })] },
  { id: 'work', widgets: [todo({ id: '3', text: 'Now', due: T }, { id: '4', text: 'Later', due: '2026-12-20' }, { id: '5', text: 'No date' }), { type: 'notes' }] },
] };
assert.equal(dueTasks(state, T).map((x) => x.text).join(), 'Late,Now');
assert.equal(taskLists(state)[0].mode.id, 'work');
state.settings.modesOn = false;
assert.equal(dueTasks(state, T).map((x) => x.text).join(), 'Now');
assert.deepEqual(dueTasks(undefined), []);

// the reminder
const day = new Date(2026, 11, 15, 20);
assert.equal(reminderAt({}, day), new Date(2026, 11, 15, 9).getTime());
assert.equal(reminderAt({ settings: { taskReminder: '18:30' } }, day), new Date(2026, 11, 15, 18, 30).getTime());
assert.equal(reminderAt({ settings: { taskReminder: '' } }, day), 0);
const t = (text, due) => ({ text, due });
assert.equal(reminderText([], T), null);
assert.equal(reminderText([t('A', T)], T).title, '1 task due today');
assert.equal(reminderText([t('A', '2026-12-01'), t('B', '2026-12-02')], T).title, '2 tasks overdue');
assert.deepEqual(reminderText([t('A', '2026-12-01'), t('B', T), t('C', T), t('D', T)], T), { title: '3 tasks due today, 1 overdue', message: 'A, B, C and 1 more' });

// dates typed at the end (today is Monday 21 Dec 2026)
const mon = new Date(2026, 11, 21);
const q = (t) => quickDate(t, mon);
assert.deepEqual(q('Essay friday'), { text: 'Essay', due: '2026-12-25', repeat: '' });
assert.deepEqual(q('Essay due Fri'), { text: 'Essay', due: '2026-12-25', repeat: '' });
assert.deepEqual(q('Gym monday'), { text: 'Gym', due: '2026-12-21', repeat: '' }); // today
assert.deepEqual(q('Call home tomorrow'), { text: 'Call home', due: '2026-12-22', repeat: '' });
assert.deepEqual(q('Pay rent monthly'), { text: 'Pay rent', due: '2026-12-21', repeat: 'month' });
assert.deepEqual(q('Gym every tue'), { text: 'Gym', due: '2026-12-22', repeat: 'week' });
assert.deepEqual(q('Call home every sunday'), { text: 'Call home', due: '2026-12-27', repeat: 'week' });
assert.deepEqual(q('Report 5 jan'), { text: 'Report', due: '2027-01-05', repeat: '' }); // next year
assert.deepEqual(q('Exam Dec 24th weekly'), { text: 'Exam', due: '2026-12-24', repeat: 'week' });
assert.deepEqual(q('Exam weekly on 24 december'), { text: 'Exam', due: '2026-12-24', repeat: 'week' });
assert.deepEqual(q('Pack in 2 weeks'), { text: 'Pack', due: '2027-01-04', repeat: '' });
// not dates
for (const t of ['Tomorrow', 'Read Monday notes', 'Buy 2 eggs', 'Watch Friday Night Lights', 'Plan 31 feb', 'friday', 'Study for SAT', 'Mail Wed']) assert.equal(q(t), null, t);
assert.deepEqual(q('Plan 31 feb tomorrow'), { text: 'Plan 31 feb', due: '2026-12-22', repeat: '' });

// right-click saves: text with its page, a link, or the page; only web addresses
assert.deepEqual(clipOf({ selectionText: ' two\nlines ', pageUrl: 'https://a.com/x' }, 'Page'), { task: { text: 'two lines', url: 'https://a.com/x' }, note: { title: 'Page', body: 'two\nlines\n\nhttps://a.com/x' } });
assert.deepEqual(clipOf({ linkUrl: 'https://www.b.com/p/', pageUrl: 'https://a.com' }, 'Page').task, { text: 'b.com/p', url: 'https://www.b.com/p/' });
assert.deepEqual(clipOf({ linkUrl: 'javascript:alert(1)', pageUrl: 'https://a.com' }, 'Page').task, { text: 'Page', url: 'https://a.com' });
assert.equal(clipOf({ selectionText: 'x'.repeat(500) }, '').task.text.length, 120);
console.log('ok');
