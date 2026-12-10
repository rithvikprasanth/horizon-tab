// Run: node test/notes.test.mjs
import assert from 'node:assert';

globalThis.window = { addEventListener() {} }; // notes.js listens for storage changes as it loads
const { mergeNotes, combineNotes } = await import('../js/notes.js');

const n = (id, at, body = '') => ({ id, title: '', body, at });
const ids = (l) => l.map((x) => x.id + x.body).join();

// another tab's new note survives, ours wins where we changed it, our deletion sticks
assert.equal(ids(mergeNotes([n('a', 1, 'old'), n('b', 2), n('gone', 3)], [n('a', 4, 'new')], new Map([['a', 1], ['gone', 1]]))), 'anew,b');
// a stale copy we didn't change doesn't undo another tab's edit
assert.equal(ids(mergeNotes([n('a', 5, 'theirs')], [n('a', 1, 'stale')], new Map())), 'atheirs');
// backup: newer copy wins, notes only here stay, junk is dropped
assert.equal(ids(combineNotes([n('a', 1, 'old'), n('b', 9, 'new'), null, { id: 5 }], [n('a', 2, 'new'), n('b', 1, 'old'), n('c', 3)])), 'bnew,c,anew');
console.log('ok');
