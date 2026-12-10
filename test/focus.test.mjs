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
console.log('ok');
