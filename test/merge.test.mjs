import assert from 'node:assert/strict';
import { merge3, stable } from '../js/merge.js';

const base = { settings: { a: 1, b: 1 }, widgets: [{ id: 'w1', data: { items: [{ id: 't1', done: false }, { id: 't2', done: false }] } }, { id: 'w2', data: {} }] };
const copy = () => JSON.parse(JSON.stringify(base));
// different settings in each tab: both kept
let m = copy(), t = copy(); m.settings.a = 2; t.settings.b = 3;
assert.deepEqual(merge3(base, m, t).settings, { a: 2, b: 3 });
// a task ticked here, one added there, a widget removed there
m = copy(); t = copy(); m.widgets[0].data.items[0].done = true; t.widgets[0].data.items.push({ id: 't3', done: false }); t.widgets.splice(1, 1);
assert.deepEqual(merge3(base, m, t).widgets, [{ id: 'w1', data: { items: [{ id: 't1', done: true }, { id: 't2', done: false }, { id: 't3', done: false }] } }]);
// added on both sides, one removed and the rest reordered here
m = copy(); t = copy(); m.widgets.unshift({ id: 'w0' }); t.widgets.push({ id: 'w3' }); m.widgets[1].data.items.reverse(); m.widgets[1].data.items.splice(0, 1);
const r = merge3(base, m, t);
assert.deepEqual(r.widgets.map((w) => w.id), ['w0', 'w1', 'w2', 'w3']);
assert.deepEqual(r.widgets[1].data.items.map((x) => x.id), ['t1']);
m = copy(); t = copy(); m.widgets.reverse(); t.widgets[0].data.x = 1;
assert.deepEqual(merge3(base, m, t).widgets.map((w) => w.id), ['w2', 'w1']);
// removed here, both changed the same thing (this tab wins), nothing changed here (theirs as it is)
m = copy(); t = copy(); delete m.settings.b; m.settings.a = 5; t.settings.a = 6;
assert.deepEqual(merge3(base, m, t).settings, { a: 5 });
t = copy(); t.settings.a = 9; assert.equal(merge3(base, copy(), t), t);
assert.deepEqual(merge3(undefined, { x: 1 }, { y: 2 }), { y: 2, x: 1 });
assert.equal(stable({ b: 1, a: { d: [{ y: 1, x: 2 }], c: 0 } }), stable({ a: { c: 0, d: [{ x: 2, y: 1 }] }, b: 1 }));
assert.notEqual(stable([1, 2]), stable([2, 1]));
t = copy(); assert.equal(merge3(base, JSON.parse(stable(base)), t), t); // the same, keys in another order: nothing changed here
console.log('ok');
