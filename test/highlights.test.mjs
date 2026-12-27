import assert from 'node:assert';

globalThis.window = { addEventListener() {} }; // highlights.js listens for storage changes as it loads
const { textLink, combineHighlights } = await import('../js/highlights.js');
const u = 'https://a.com/p?x=1';
assert.equal(textLink(u, 'well-known, fact & more'), u + '#:~:text=well%2Dknown%2C%20fact%20%26%20more');
assert.equal(textLink(u + '#part', 'one  two'), u + '#part:~:text=one%20two');
assert.equal(textLink(u + '#:~:text=old', 'new'), u + '#:~:text=new');
assert.equal(textLink(u, 'a b c d e f g h i j k l m'), u + '#:~:text=a%20b%20c%20d%20e,i%20j%20k%20l%20m');
assert.equal(textLink(u, 'First line here\n\nLast line here'), u + '#:~:text=First%20line%20here,Last%20line%20here');
const h = (id, at, url = u) => ({ id, at, url, text: 't' });
assert.deepEqual(combineHighlights([h('a', 1), h('b', 3), h('c', 4, 'javascript:1'), {}], [h('a', 2)]).map((x) => [x.id, x.at]), [['b', 3], ['a', 2]]);
assert.deepEqual(combineHighlights(undefined, []), []);
console.log('ok');
