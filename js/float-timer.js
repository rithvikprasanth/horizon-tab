// The Pomodoro in a small window that stays on top of other windows (Document Picture-in-Picture).
// Chrome closes it with the tab that opened it, so while it's open, links on this page open in new tabs.
// The widget is rebuilt now and then (another tab saved): it reconnects by its id and the window carries on.
const timers = new Map(); // widget id -> { alive, beat, toggle, skip, view }
let win = null, shown = null;

const CSS = `
  html, body { height: 100%; margin: 0; }
  body { display: grid; grid-template: 1fr auto / 1fr auto; align-items: center; gap: 2px 10px; box-sizing: border-box; padding: 12px 16px 16px; background: #111417; color: #fff; font: 500 13px/1.3 Inter, system-ui, sans-serif; user-select: none; overflow: hidden; }
  b { display: block; font-size: clamp(34px, 19vw, 84px); line-height: 1; letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
  p { margin: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: rgba(255,255,255,.62); }
  button { border: 0; border-radius: 999px; padding: 8px 14px; background: rgba(255,255,255,.13); color: #fff; font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; white-space: nowrap; }
  button:hover { background: rgba(255,255,255,.22); }
  button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
  .go { background: #2b7fdc; } .go:hover { background: #3a8fee; }
  .bar { position: fixed; inset: auto 0 0; height: 4px; background: #3393f8; transform-origin: left; }
  .rest .bar { background: #5ec8e5; }`;

function paint() {
  const t = timers.get(shown);
  if (!t?.alive()) return win.close(); // removed, or you switched to a mode without it
  t.beat();
  const v = t.view(), $ = (s) => win.document.querySelector(s);
  const put = (s, text) => { const el = $(s); if (el.textContent !== text) el.textContent = text; };
  put('b', v.time); put('p', [v.phase, v.task].filter(Boolean).join(' · ')); put('.go', v.go); put('.skip', v.next);
  $('.bar').style.transform = `scaleX(${v.done})`;
  win.document.body.classList.toggle('rest', v.rest);
  win.document.title = `${v.time} ${v.phase}`;
}

export const floatTimer = {
  available: 'documentPictureInPicture' in globalThis,
  isOpen: () => !!win,
  connect: (id, timer) => timers.set(id, timer),
  async open(id) {
    shown = id;
    if (win) return win.focus();
    win = await documentPictureInPicture.requestWindow({ width: 300, height: 150 });
    const doc = win.document;
    doc.head.append(Object.assign(doc.createElement('style'), { textContent: CSS }));
    doc.body.innerHTML = '<b role="timer"></b><button type="button" class="go"></button><p></p><button type="button" class="skip"></button><div class="bar"></div>';
    doc.querySelector('.go').addEventListener('click', () => { timers.get(shown).toggle(); paint(); });
    doc.querySelector('.skip').addEventListener('click', () => { timers.get(shown).skip(); paint(); });
    win.addEventListener('pagehide', () => { win = null; });
    win.setInterval(paint, 250); // its own clock: this tab's is slowed down while it's hidden
    paint();
  },
};

if (floatTimer.available) document.addEventListener('click', (e) => {
  const a = win && e.target.closest?.('a[href^="http"]');
  if (a) { a.target = '_blank'; a.rel = 'noopener'; }
}, true);
