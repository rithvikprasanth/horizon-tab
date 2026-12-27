import assert from 'node:assert';
import { weekRecap, recapText } from '../js/recap.js';
import { dayKey } from '../js/timefmt.js';
import { tick, remember } from '../js/tasks.js';
const now = new Date(), day = (n) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
const state = { activeProfile: 'a', profiles: [
  { id: 'a', widgets: [
    { type: 'pomodoro', data: { history: { [day(0)]: 25, [day(-6)]: 50, [day(-7)]: 30 } } },
    { type: 'todo', data: { log: { [day(0)]: 2, [day(-8)]: 9 }, items: [{ text: 'late', due: day(-1) }, { text: 'today', due: day(0) }, { text: 'Essay', due: day(7) }, { text: 'far', due: day(8) }, { text: 'done', due: day(2), done: true }, { text: 'undated' }] } },
    { type: 'countdown', data: { items: [{ title: 'Exam', date: day(3) }] } }] },
  { id: 'b', widgets: [{ type: 'pomodoro', data: { history: { [day(-1)]: 60 } } }, { type: 'todo', data: {} }, { type: 'habits', data: { habits: [{ name: 'Read', done: { [day(0)]: 1, [day(-1)]: 1, [day(-2)]: 1 } }, { name: 'Run', done: {} }] } }] },
] };
const r = weekRecap(state);
assert.deepEqual(r, { focus: 135, before: 30, tasks: 2, streak: { name: 'Read', days: 3 }, next: [{ title: 'Exam', due: day(3) }, { title: 'Essay', due: day(7) }] });
assert.deepEqual(recapText(r).stats, [['2h 15m', 'focused · 1h 45m more than the week before'], ['2', 'tasks finished'], ['3 days', 'best habit streak: Read']]);
assert.deepEqual(recapText(weekRecap({ profiles: [] })), { stats: [], next: [], more: 0 }, 'nothing is left out, not shown as 0');

// Finished tasks are counted on their day, and uncounted when taken back.
const T = '2026-12-27', a = { id: 'a' }, b = { id: 'b', due: T, from: T, repeat: 'week' }, list = { items: [a, b] };
tick(list, a, '2026-12-26'); assert.deepEqual(list.log, { '2026-12-26': 1 });
tick(list, a, T); assert.deepEqual(list.log, {}, 'unticked the day after: that day');
let back = remember(list, [b]);
tick(list, b, T); assert.equal(list.log[T], 1);
back(list); assert.deepEqual([list.log, b.due], [{}, T], 'undo uncounts');
tick(list, b, T); back = remember(list, [b]); tick(list, b, T); assert.equal(list.log[T], 2, 'a repeating task counts each time');
back(list); assert.equal(list.log[T], 1);
list.completed = 'remove'; back = remember(list, [a]); tick(list, a, T); assert.equal(list.log[T], 2);
back(list); assert.deepEqual([list.log[T], list.items.length], [1, 2]);
tick(list, a, T); list.items.push(a); back = remember(list, [a]); list.items = [b];
back(list); assert.equal(list.log[T], 2, 'undoing a delete changes no count');
console.log('ok');
