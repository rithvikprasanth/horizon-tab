import assert from 'node:assert';
import { dueCards, answer, nextUp, parseCards, fresh } from '../js/cards.js';
const day = (d, h = 10) => new Date(2026, 11, d, h);
const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c', due: '2026-12-30', seen: 5 };
const deck = [a, b, c], ids = (d) => dueCards(deck, d).map((x) => x.id);
assert.deepEqual(ids('2026-12-26'), ['a', 'b'], 'new cards are due, later ones are not');
answer(a, false, day(26));
assert.deepEqual(ids('2026-12-26'), ['b', 'a'], 'wrong: again today, after the others');
answer(a, true, day(26, 11)); answer(b, true, day(26, 11));
assert.deepEqual(ids('2026-12-26'), []);
assert.deepEqual(nextUp(deck, '2026-12-26'), { day: '2026-12-27', n: 2 });
answer(a, true, day(27)); assert.equal(a.due, '2026-12-30'); // 3 days
answer(a, true, day(30)); assert.equal(a.due, '2027-01-06'); // 7 days, over the new year
answer(a, false, new Date(2027, 0, 6)); assert.equal(a.due, '2027-01-06', 'wrong: back to the start');
for (let i = 0; i < 20; i++) answer(b, true, day(26));
assert.equal(b.due, '2027-04-25', 'never longer than 120 days');

assert.deepEqual(parseCards('Biology\nCell :: The smallest unit of life\n- DNA::Carries genes\nnot a card: really\nport\t443'),
  [{ q: 'Cell', a: 'The smallest unit of life' }, { q: 'DNA', a: 'Carries genes' }, { q: 'port', a: '443' }]);
assert.deepEqual(parseCards('Q: What is osmosis?\nA: Water moving\nacross a membrane\n\nSome other line\nQ. Second\nA. Yes\nQ: no answer'),
  [{ q: 'What is osmosis?', a: 'Water moving\nacross a membrane' }, { q: 'Second', a: 'Yes' }]);
assert.deepEqual(parseCards('See https://x.com/a and 10:30'), []);
assert.deepEqual(parseCards(undefined), []);
assert.deepEqual(fresh([{ q: 'cell' }], [{ q: 'Cell', a: '1' }, { q: 'DNA', a: '2' }, { q: 'dna', a: '3' }]), [{ q: 'DNA', a: '2' }]);
console.log('ok');
