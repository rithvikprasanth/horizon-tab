import { logFocus, lastWeek, focusStreak, minutesText } from '../js/focus.js';
// Run: node test/focus.test.mjs
import assert from 'node:assert';
import { siteList, blockingTimers } from '../js/focus.js';
import { daysTo, dueLabel } from '../js/timefmt.js';

// one bad entry would make Chrome refuse the whole block list
assert.deepEqual(siteList('https://www.YouTube.com/feed, reddit.com reddit.com; nonsense, a b.c, http://x.com:80'), ['youtube.com', 'reddit.com', 'x.com']);
assert.deepEqual(siteList(undefined), []);
const pomo = (block, phase, endsAt) => ({ type: 'pomodoro', data: { block, run: { running: true, phase, endsAt } } });
const soon = Date.now() + 60000;
const state = { profiles: [{ widgets: [pomo(true, 'focus', soon), pomo(true, 'short', soon), pomo(false, 'focus', soon), pomo(true, 'focus', 1)] }, {}] };
assert.equal(blockingTimers(state).length, 1);
const from = new Date(2026, 11, 31, 23, 59);
assert.equal(daysTo('2027-01-01', from), 1);
assert.equal(dueLabel('2026-12-30', from), 'Yesterday');

const day = new Date(2026, 0, 3); // Jan 3
let h = logFocus({ '2025-08-01': 25, '2026-01-01': 25 }, '2026-01-03', 25, day);
h = logFocus(h, '2026-01-03', 12, day);
assert.deepEqual(h, { '2026-01-01': 25, '2026-01-03': 37 }); // added up; older than 120 days dropped
assert.deepEqual(lastWeek(h, day).slice(-3), [['2026-01-01', 25], ['2026-01-02', 0], ['2026-01-03', 37]]);
assert.equal(lastWeek(h, day)[0][0], '2025-12-28');
assert.equal(focusStreak({ '2026-01-02': 5, '2026-01-01': 5 }, day), 2); // today not started yet
assert.equal(focusStreak({ '2026-01-03': 5, '2026-01-02': 5, '2025-12-31': 5 }, day), 2);
assert.equal(focusStreak({}, day), 0);
assert.deepEqual([95, 60, 40, 0].map(minutesText), ['1h 35m', '1h', '40m', '0m']);
console.log('ok');
