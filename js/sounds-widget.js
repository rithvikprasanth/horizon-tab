// Focus sounds: pick one to play it, pick it again to stop. The background script plays it (js/offscreen.js),
// so it carries on when you leave the new tab.
// 'sound:prefs' (chosen sound, volume, play with Pomodoro) is saved; what's playing now lasts until Chrome closes.
import * as store from './store.js';
import { SOUNDS } from './sound-synth.js';

const PREFS = 'sound:prefs';
let prefs = { kind: 'rain', volume: 50, follow: false }, playing = false;
const drawers = new Set();
const redraw = () => { for (const fn of [...drawers]) fn(); };
const setPrefs = (patch) => { prefs = { ...prefs, ...patch }; return store.set({ [PREFS]: prefs }); };
const play = (on) => chrome.runtime.sendMessage({ playSound: on });
const session = globalThis.chrome?.storage?.session;
const ready = Promise.all([store.get(PREFS), session?.get('sound')]).then(([p, s]) => { prefs = { ...prefs, ...p[PREFS] }; playing = !!s?.sound?.on; redraw(); });
globalThis.chrome?.storage?.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[PREFS]) prefs = { ...prefs, ...changes[PREFS].newValue };
  else if (area === 'session' && changes.sound) playing = !!changes.sound.newValue?.on;
  else return;
  redraw();
});

/** The "play with Pomodoro" switch, for this widget's settings and Pomodoro's. */
export const followRow = () => ({ label: 'Play a focus sound', hint: 'Starts and stops with your focus sessions', get: () => prefs.follow, set: (v) => { setPrefs({ follow: v }); } });

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  rain: svg('<path d="M7.2 14h9.9a3.9 3.9 0 0 0 .5-7.77 5.6 5.6 0 0 0-10.8 1.3A3.3 3.3 0 0 0 7.2 14z"/><path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"/>'),
  waves: svg('<path d="M3 9c2 0 2.5-2 4.5-2S10 9 12 9s2.5-2 4.5-2S19 9 21 9M3 14c2 0 2.5-2 4.5-2s2.5 2 4.5 2 2.5-2 4.5-2 2.5 2 4.5 2M3 19c2 0 2.5-2 4.5-2s2.5 2 4.5 2 2.5-2 4.5-2 2.5 2 4.5 2"/>'),
  cafe: svg('<path d="M4 10h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 4c-.6.8-.6 1.7 0 2.5M12 4c-.6.8-.6 1.7 0 2.5"/>'),
  brown: svg('<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>'),
};

export const soundWidgets = {
  sounds: {
    name: 'Focus sounds',
    description: 'Rain, waves, a café or brown noise. Keeps playing when you leave this tab, and can follow the Pomodoro.',
    icon: ICONS.brown,
    hideName: true,
    size: '2x2',
    sizes: ['2x2', '4x2'],
    create: () => ({}),
    mount(body) {
      body.innerHTML = `
        <div class="fs">
          <div class="fs-grid" role="group" aria-label="Focus sounds">${SOUNDS.map(([id, name]) => `<button type="button" data-kind="${id}" aria-pressed="false">${ICONS[id]}<span>${name}</span></button>`).join('')}</div>
          <input class="fs-vol" type="range" min="0" max="100" step="1" aria-label="Volume" title="Volume">
        </div>`;
      const buttons = [...body.querySelectorAll('button')], volume = body.querySelector('.fs-vol');
      function draw() {
        if (!body.isConnected) return drawers.delete(draw);
        for (const b of buttons) b.setAttribute('aria-pressed', String(playing && b.dataset.kind === prefs.kind));
        if (document.activeElement !== volume) volume.value = prefs.volume;
      }
      for (const b of buttons) {
        b.addEventListener('click', async () => {
          const { kind } = b.dataset, on = !(playing && kind === prefs.kind);
          if (on) await setPrefs({ kind });
          await play(on);
        });
      }
      volume.addEventListener('change', () => setPrefs({ volume: +volume.value }));
      drawers.add(draw);
      ready.then(draw);
    },
    settings: () => [{ ...followRow(), label: 'Play with Pomodoro' }],
  },
};
