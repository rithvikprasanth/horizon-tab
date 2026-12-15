// Habits and 2048.
//
// Habits: a row per habit with the last 7 days as dots. Click a dot to tick that day;
// the flame counts your current streak (today counts once you tick it, so a streak
// doesn't "break" in the morning before you've had the chance).
//
// 2048: the classic sliding-tiles game for breaks. Click the board, then use the arrow keys
// (or WASD), or swipe/drag on it. Your board, score and best score are saved, so you can stop
// mid-game and pick it up on the next new tab.

const uid = () => Math.random().toString(36).slice(2, 10);
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

const ICON_HABIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="7" r="2.2"/><circle cx="12" cy="7" r="2.2"/><circle cx="18" cy="7" r="2.2"/><circle cx="6" cy="16" r="2.2"/><path d="M10.5 16.2l1.4 1.4 3-3"/><circle cx="18" cy="16" r="2.2"/></svg>';
const ICON_2048 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.8"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.8"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.8" fill="currentColor"/></svg>';
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5c.6 3.1-1 4.9-2.6 6.6C7.8 10.8 6.5 12.4 6.5 15a5.5 5.5 0 0 0 11 0c0-2.3-1.1-3.6-2-4.6-.3 1.3-1 2.1-1.9 2.4.4-3.4-.4-7.3-1.6-10.3Z"/></svg>';

/* ======================= Habits ======================= */

/** Days in a row ending today (or yesterday, if today isn't ticked yet). */
export function streakOf(done) {
  let n = 0;
  let i = done[dayKey(daysAgo(0))] ? 0 : 1;
  while (done[dayKey(daysAgo(i))]) { n++; i++; }
  return n;
}

const habits = {
  name: 'Habits',
  description: 'Tick off daily habits and keep your streaks going. Click a day to mark it.',
  icon: ICON_HABIT,
  hideName: true,
  size: '4x2',
  sizes: ['2x2', '4x2', '4x4', '2x4'],
  create: () => ({ habits: [{ id: uid(), name: 'Code 30 min', done: {} }, { id: uid(), name: 'Read', done: {} }] }),
  mount(body, w, api) {
    const d = w.data;
    if (!Array.isArray(d.habits)) d.habits = [];
    body.innerHTML = `
      <div class="hb">
        <div class="hb-head"><span class="hb-title">Habits</span><span class="hb-count"></span></div>
        <div class="hb-days" aria-hidden="true"></div>
        <ul class="hb-list"></ul>
        <form class="hb-add" hidden><input type="text" maxlength="30" placeholder="New habit" aria-label="New habit"></form>
        <button type="button" class="hb-plus">+ Add habit</button>
      </div>`;
    const $ = (c) => body.querySelector(c);
    const list = $('.hb-list'), count = $('.hb-count'), dayRow = $('.hb-days');
    const form = $('.hb-add'), input = form.querySelector('input'), plus = $('.hb-plus');
    const card = body.closest('.widget');
    const DAYS = 7;

    function draw() {
      const today = dayKey(daysAgo(0));
      const doneToday = d.habits.filter((h) => h.done[today]).length;
      count.textContent = d.habits.length ? `${doneToday}/${d.habits.length} today` : '';
      card?.classList.toggle('hb-all', d.habits.length > 0 && doneToday === d.habits.length);
      card?.classList.toggle('hb-empty', !d.habits.length);
      // Day letters over the dot columns, oldest on the left, today last.
      dayRow.innerHTML = '<span></span><span class="hb-dl">' + Array.from({ length: DAYS }, (_, k) => {
        const day = daysAgo(DAYS - 1 - k);
        return `<i class="${k === DAYS - 1 ? 'today' : ''}">${day.toLocaleDateString(undefined, { weekday: 'narrow' })}</i>`;
      }).join('') + '</span><span></span>';
      list.replaceChildren(...d.habits.map((h) => {
        const li = document.createElement('li');
        li.className = 'hb-row';
        const name = document.createElement('span');
        name.className = 'hb-name';
        name.textContent = h.name;
        name.title = h.name;
        const dots = document.createElement('span');
        dots.className = 'hb-dots';
        for (let k = 0; k < DAYS; k++) {
          const day = daysAgo(DAYS - 1 - k), key = dayKey(day), on = !!h.done[key];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'hb-dot' + (on ? ' on' : '') + (k === DAYS - 1 ? ' today' : '');
          b.setAttribute('aria-pressed', String(on));
          b.setAttribute('aria-label', `${h.name}, ${day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}`);
          b.addEventListener('click', () => {
            if (h.done[key]) delete h.done[key]; else h.done[key] = 1;
            api.save();
            draw();
          });
          dots.append(b);
        }
        const s = streakOf(h.done);
        const streak = document.createElement('span');
        streak.className = 'hb-streak' + (s ? ' hot' : '');
        streak.innerHTML = FLAME + '<b></b>';
        streak.querySelector('b').textContent = s;
        streak.title = s ? `${s}-day streak` : 'No streak yet';
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'hb-del';
        del.textContent = '×';
        del.setAttribute('aria-label', `Remove ${h.name}`);
        del.addEventListener('click', () => {
          const at = d.habits.indexOf(h);
          d.habits = d.habits.filter((x) => x !== h);
          api.save();
          draw();
          api.undo('Habit removed', (now) => now.habits.splice(at, 0, h));
        });
        li.append(name, dots, streak, del);
        return li;
      }));
    }

    function openForm(on) {
      form.hidden = !on; plus.hidden = on;
      card?.classList.toggle('hb-adding', on);
      if (on) { input.value = ''; input.focus(); }
    }
    plus.addEventListener('click', () => openForm(true));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.replace(/\s+/g, ' ').trim();
      if (name) { d.habits.push({ id: uid(), name, done: {} }); api.save(); }
      openForm(false);
      draw();
    });
    input.addEventListener('blur', () => setTimeout(() => { if (!form.hidden && !input.value.trim()) openForm(false); }, 150));
    form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openForm(false); } });

    // Forget days older than about four months so the saved data stays small.
    const cutoff = dayKey(daysAgo(120));
    for (const h of d.habits) for (const k of Object.keys(h.done || (h.done = {}))) if (k < cutoff) delete h.done[k];

    draw();
    // Roll over at midnight.
    let shown = dayKey(daysAgo(0));
    const timer = setInterval(() => {
      if (!body.isConnected) return clearInterval(timer);
      const now = dayKey(daysAgo(0));
      if (now !== shown) { shown = now; draw(); }
    }, 60000);
  },
  settings: (w) => [
    {
      actions: [
        { label: 'Clear ticks', title: 'Keep the habits, clear every tick and streak', disabled: () => !w.data.habits?.some((h) => Object.keys(h.done || {}).length), run: () => { for (const h of w.data.habits) h.done = {}; } },
      ],
    },
  ],
};

/* ======================= 2048 ======================= */

/**
 * Slide one line of 4 toward index 0 and merge equal neighbours once.
 * [2,2,4,0] → { line: [4,4,0,0], gained: 4 }    [2,2,2,2] → [4,4,0,0]    [4,0,4,8] → [8,8,0,0]
 */
export function slideLine(line) {
  const tiles = line.filter(Boolean);
  const out = [];
  const merged = []; // positions in `out` that came from a merge
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) { merged.push(out.length); out.push(tiles[i] * 2); gained += tiles[i] * 2; i++; } // merge, skip the partner
    else out.push(tiles[i]);
  }
  while (out.length < 4) out.push(0);
  return { line: out, gained, merged };
}

// Board cells are 0..15, row by row. For each direction, the 4 lines listed from the edge tiles slide toward.
const LINES = {
  left: [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)),
  right: [0, 1, 2, 3].map((r) => [3, 2, 1, 0].map((c) => r * 4 + c)),
  up: [0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)),
  down: [0, 1, 2, 3].map((c) => [3, 2, 1, 0].map((r) => r * 4 + c)),
};

/** The board after a move: { board, gained, moved, merged: [cells that merged] }. */
export function move(board, dir) {
  const next = board.slice();
  let gained = 0;
  const merged = [];
  for (const cells of LINES[dir]) {
    const before = cells.map((i) => board[i]);
    const { line, gained: g, merged: m } = slideLine(before);
    gained += g;
    cells.forEach((cell, k) => { next[cell] = line[k]; });
    for (const k of m) merged.push(cells[k]);
  }
  return { board: next, gained, moved: next.some((v, i) => v !== board[i]), merged };
}

export function canMove(board) {
  return ['left', 'right', 'up', 'down'].some((dir) => move(board, dir).moved);
}

/** Put a 2 (90%) or 4 (10%) in a random empty cell; returns that cell or -1. */
function spawn(board) {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return -1;
  const cell = empty[Math.floor(Math.random() * empty.length)];
  board[cell] = Math.random() < 0.9 ? 2 : 4;
  return cell;
}

function freshBoard() {
  const b = Array(16).fill(0);
  spawn(b); spawn(b);
  return b;
}

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' };

const game2048 = {
  name: '2048',
  description: 'Slide the tiles and join matching numbers. Arrow keys or swipe. A good five-minute break.',
  icon: ICON_2048,
  hideName: true,
  size: '4x4',
  sizes: ['2x2', '4x4'],
  create: () => ({ board: freshBoard(), score: 0, best: 0 }),
  mount(body, w, api) {
    const d = w.data;
    if (!Array.isArray(d.board) || d.board.length !== 16) { d.board = freshBoard(); d.score = 0; }
    body.innerHTML = `
      <div class="g2">
        <div class="g2-head">
          <span class="g2-score"><small>Score</small><b class="g2-now">0</b></span>
          <span class="g2-score"><small>Best</small><b class="g2-best">0</b></span>
          <button type="button" class="g2-new" title="New game">New</button>
        </div>
        <div class="g2-board" tabindex="0" role="application" aria-label="2048 board. Use the arrow keys to slide the tiles."></div>
        <div class="g2-over" hidden><p></p><button type="button" class="g2-again"></button></div>
        <div class="g2-hint">Click the board, then use the arrow keys or swipe</div>
      </div>`;
    const $ = (c) => body.querySelector(c);
    const boardEl = $('.g2-board'), now = $('.g2-now'), best = $('.g2-best'), over = $('.g2-over');
    const cells = Array.from({ length: 16 }, () => {
      const c = document.createElement('div');
      c.className = 'g2-cell';
      boardEl.append(c);
      return c;
    });

    function paint(pop = -1, merged = []) {
      d.board.forEach((v, i) => {
        const c = cells[i];
        c.textContent = v || '';
        c.dataset.v = v ? String(Math.min(v, 4096)) : '';
        c.classList.toggle('big', v >= 1024);
        c.classList.remove('pop', 'merge');
        if (i === pop) { void c.offsetWidth; c.classList.add('pop'); }
        else if (merged.includes(i)) { void c.offsetWidth; c.classList.add('merge'); }
      });
      now.textContent = d.score || 0;
      best.textContent = d.best || 0;
    }

    function finish(text, again) {
      over.hidden = false;
      over.querySelector('p').textContent = text;
      over.querySelector('.g2-again').textContent = again;
    }

    function play(dir) {
      if (!over.hidden && !d.won) return;
      const res = move(d.board, dir);
      if (!res.moved) return;
      d.board = res.board;
      d.score = (d.score || 0) + res.gained;
      if (d.score > (d.best || 0)) d.best = d.score;
      const pop = spawn(d.board);
      paint(pop, res.merged);
      if (!d.won && d.board.includes(2048)) { d.won = true; finish('You made 2048!', 'Keep going'); }
      else if (!canMove(d.board)) finish('No moves left', 'Try again');
      api.save();
    }

    function newGame() {
      d.board = freshBoard();
      d.score = 0;
      d.won = false;
      over.hidden = true;
      paint();
      api.save();
      boardEl.focus();
    }

    // Keys only while the board has focus, and they stop here: the dock's arrow keys and
    // type-to-search don't fire while you play.
    boardEl.addEventListener('keydown', (e) => {
      const dir = KEYS[e.key];
      if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      play(dir);
    });

    // Swipe or drag on the board. Stopping the pointerdown keeps the widget from being picked up.
    let start = null;
    boardEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      boardEl.focus();
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      boardEl.setPointerCapture?.(e.pointerId);
    });
    boardEl.addEventListener('pointerup', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; // a click, not a swipe
      play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
    boardEl.addEventListener('pointercancel', () => { start = null; });
    boardEl.addEventListener('focus', () => body.closest('.widget')?.classList.add('g2-playing'));
    boardEl.addEventListener('blur', () => body.closest('.widget')?.classList.remove('g2-playing'));

    $('.g2-new').addEventListener('click', newGame);
    over.querySelector('.g2-again').addEventListener('click', () => {
      if (d.won && canMove(d.board) && over.querySelector('p').textContent.startsWith('You')) { over.hidden = true; boardEl.focus(); }
      else newGame();
    });

    paint();
    if (!canMove(d.board)) finish('No moves left', 'Try again');
  },
  settings: (w) => [
    {
      actions: [
        { label: 'New game', run: () => { w.data.board = freshBoard(); w.data.score = 0; w.data.won = false; } },
        { label: 'Reset best', disabled: () => !w.data.best, run: () => { w.data.best = 0; } },
      ],
    },
  ],
};

export const funWidgets = { habits, game2048 };
