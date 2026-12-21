// Two new tabs can change your setup at nearly the same moment. Each keeps a copy of what was saved
// when it last looked (base); before saving it merges its changes (mine) into what's saved now (theirs),
// so neither tab's change is lost. If both changed the same thing, this tab's change wins.

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** JSON with every object's keys in order: Chrome's storage hands objects back with their keys sorted. */
export const stable = (v) => JSON.stringify(v, (k, x) => (isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
const same = (a, b) => stable(a) === stable(b);
const byId = (arr) => Array.isArray(arr) && arr.every((x) => isObj(x) && x.id !== undefined);

export function merge3(base, mine, theirs) {
  if (same(mine, base) || same(mine, theirs)) return theirs;
  if (same(theirs, base)) return mine;
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = merge3(b[k], mine[k], theirs[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (byId(mine) && byId(theirs) && (base === undefined || byId(base))) return mergeList(base || [], mine, theirs);
  return mine;
}

// Lists of things with ids (modes, widgets, apps, tasks): merge each one, keep what either side added,
// drop what either side removed, and keep the order of the side that reordered.
function mergeList(base, mine, theirs) {
  const find = (arr) => new Map(arr.map((x) => [x.id, x]));
  const b = find(base), m = find(mine), t = find(theirs);
  const ids = (arr) => arr.map((x) => x.id).join('\n');
  const keep = (id) => !(b.has(id) && (!m.has(id) || !t.has(id)));
  const out = (ids(theirs) === ids(base) ? mine : theirs).map((x) => x.id).filter(keep);
  // what only the other side added goes after the item before it there
  for (const list of [mine, theirs]) {
    list.forEach((x, i) => {
      if (out.includes(x.id) || !keep(x.id)) return;
      const prev = list.slice(0, i).reverse().find((y) => out.includes(y.id));
      out.splice(prev ? out.indexOf(prev.id) + 1 : 0, 0, x.id);
    });
  }
  return out.map((id) => merge3(b.get(id), m.get(id), t.get(id)));
}
