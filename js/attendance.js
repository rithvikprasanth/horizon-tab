// Attendance: finds the attendance table on any university portal's page and says how many classes
// you can miss. No page code in here except pageTables, so the background script and tests use it too.

export const PORTAL = 'att:portal'; // { url, page, rows, at, tried, state }. Left out of backups.

/** Every table on a page as rows of text. Also runs inside the portal's own page, so it can't use anything outside itself. */
export const pageTables = (doc = document) => ({
  url: location.href,
  tables: [...doc.querySelectorAll('table')].map((t) => [...t.rows].slice(0, 300).map((r) => [...r.cells].flatMap((c) =>
    [c.textContent.replace(/\s+/g, ' ').trim().slice(0, 200), ...Array(Math.min(c.colSpan, 30) - 1).fill('')]))),
});

// What a heading means. The first match wins, so "Absent %" isn't a percentage you attended.
const HEADINGS = [
  ['skip', /absent|missed|credit|\bmarks?\b|grade/],
  ['pct', /%|percent/],
  ['type', /\btype\b/],
  ['present', /present|attended/],
  ['held', /conducted|\bheld\b|delivered|engaged|total|\bno\.? of (class|lecture|session|hour)|^(classes|lectures|sessions|hours)$/],
  ['code', /\bcode\b/],
  ['name', /course|subject|paper|module/],
  ['both', /attendance/], // "36/43"
];
function columns(cells) {
  const at = {};
  cells.forEach((text, i) => {
    const kind = text.length < 50 && HEADINGS.find(([, re]) => re.test(text.toLowerCase()))?.[0];
    if (kind) at[kind] ??= i;
  });
  at.name ??= at.code;
  const counts = (at.held !== undefined && at.present !== undefined) || at.both !== undefined;
  // A lone percentage could be a marks table, so something has to say attendance.
  return at.name !== undefined && (counts || (at.pct !== undefined && cells.some((c) => /attend|present/i.test(c)))) ? at : null;
}
const num = (text) => (/^\d+(\.\d+)?\s*%?$/.test(text || '') ? parseFloat(text) : null);
const TOTAL = /^((grand|sub|overall)[ -]?)?total\b[^a-z]*$|^(overall|average|aggregate)( attendance)?[^a-z]*$/i;

function readTable(rows) {
  // shortcut: headings that span two rows aren't understood, add it when a real portal needs it
  const head = rows.slice(0, 5).findIndex(columns);
  if (head < 0) return [];
  const at = columns(rows[head]);
  return rows.slice(head + 1).flatMap((cells) => {
    const name = cells[at.name];
    if (!name || cells.some((c) => TOTAL.test(c))) return [];
    let held = num(cells[at.held]), present = num(cells[at.present]);
    const both = /^(\d+)\s*\/\s*(\d+)/.exec(cells[at.both] || '');
    if (both && (held === null || present === null)) [present, held] = [+both[1], +both[2]];
    const type = cells[at.type] || '';
    if (held !== null && present !== null) return present <= held ? [{ name, type, held, present }] : [];
    const pct = num(cells[at.pct]);
    return pct !== null && pct <= 100 ? [{ name, type, pct }] : [];
  });
}

/** [{ name, type, held, present }] (or { name, type, pct }) from the page's best table, [] if there's none. */
export function readAttendance(tables) {
  const worth = (rows) => rows.length + 1000 * rows.filter((r) => r.held !== undefined).length;
  return tables.map(readTable).reduce((best, rows) => (worth(rows) > worth(best) ? rows : best), []);
}

/** Attended so far in percent, or null before the first class. */
export const percent = (r) => (r.pct !== undefined ? r.pct : r.held ? (100 * r.present) / r.held : null);

/** All subjects together, when the portal gives the class counts. */
export function overall(rows) {
  const counted = rows.filter((r) => r.held !== undefined);
  const sum = (k) => counted.reduce((n, r) => n + r[k], 0);
  return counted.length ? { held: sum('held'), present: sum('present') } : null;
}

/** "Can miss 2" or "Attend next 3" for a target in whole percent. Whole-number maths, so 75% is exactly 75%. */
export function advice({ held, present }, target) {
  if (!held) return '';
  const spare = 100 * present - target * held;
  if (spare < 0) return target >= 100 ? 'Can’t reach 100%' : `Attend next ${Math.ceil(-spare / (100 - target))}`;
  const miss = Math.floor(spare / target);
  return miss ? `Can miss ${miss}` : 'Can’t miss any';
}
