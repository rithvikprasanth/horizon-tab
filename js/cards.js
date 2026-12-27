// Flashcards: when each card comes back, and reading cards out of a note. No page code, so tests can use it.
import { dayKey } from './timefmt.js';

const WAIT = [0, 1, 3, 7, 14, 30, 60, 120]; // days until a card comes back, by how many times in a row you knew it

/** Cards to go through today: new ones first, then the longest unseen. One you just got wrong goes to the back. */
export const dueCards = (cards, today = dayKey()) => (cards || []).filter((c) => (c.due || '') <= today).sort((a, b) => (a.seen || 0) - (b.seen || 0));

export function answer(card, knew, now = new Date()) {
  card.step = knew ? Math.min((card.step || 0) + 1, WAIT.length - 1) : 0;
  card.due = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + WAIT[card.step]));
  card.seen = now.getTime();
}

/** The next day with cards, and how many: { day, n }, or null. */
export function nextUp(cards, today = dayKey()) {
  const later = (cards || []).filter((c) => c.due > today).map((c) => c.due).sort();
  return later.length ? { day: later[0], n: later.filter((d) => d === later[0]).length } : null;
}

const MAX = 600; // letters on one side
export const tidy = (list) => list.map(({ q, a }) => ({ q: String(q ?? '').trim().slice(0, MAX), a: String(a ?? '').trim().slice(0, MAX) })).filter((c) => c.q && c.a);

/** Cards written in a note: "term :: meaning" on a line, or "Q: …" with "A: …" under it (an answer can run on). */
export function parseCards(text) {
  const out = [];
  let open = null; // the Q: being read
  for (const line of String(text || '').split(/\r?\n/)) {
    const q = /^\s*Q[:.)]\s*(.+)/i.exec(line), a = /^\s*A[:.)]\s*(.*)/i.exec(line), pair = /^\s*(?:[-*•]\s+)?(.+?)\s*(?:::|\t)\s*(.+)$/.exec(line);
    if (q) out.push(open = { q: q[1], a: null });
    else if (a && open) open.a = open.a === null ? a[1] : `${open.a}\n${line}`;
    else if (pair) { out.push({ q: pair[1], a: pair[2] }); open = null; }
    else if (!line.trim()) { if (open?.a) open = null; } else if (open && open.a !== null) open.a += '\n' + line.trim();
  }
  return tidy(out);
}

/** The ones that aren't in the deck yet. */
export function fresh(cards, found) {
  const have = new Set((cards || []).map((c) => c.q.toLowerCase()));
  return found.filter(({ q }) => !have.has(q.toLowerCase()) && have.add(q.toLowerCase()));
}
