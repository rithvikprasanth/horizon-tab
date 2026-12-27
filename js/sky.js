// Living wallpaper: rain, snow, fog or stars drawn over the picture. Half of it is on a canvas behind the
// clock and the hills, half on one in front, so the weather has depth. Drawn gently to save battery:
// at most 30 frames a second, not at all in a hidden tab, and still when you've asked for less motion.
import { kindOf } from './weather.js';
import { reducedMotion } from './motion.js';

const FRESH = 3 * 60 * 60 * 1000; // older weather than this (offline) no longer says what it's like outside
/** What to draw for a choice ('off', 'auto', 'rain', …), the last weather reading and the time: { kind, night, dim }. */
export function skyFor(choice, wx, now = new Date()) {
  if (!choice || choice === 'off') return { kind: '', night: false, dim: 1 };
  let kind = choice, night = choice === 'stars';
  if (choice === 'auto') {
    const known = wx && now - wx.at < FRESH;
    night = known ? !wx.isDay : now.getHours() < 6 || now.getHours() >= 19;
    kind = known ? kindOf(wx.code) : 'clear';
    if (kind === 'clear' || kind === 'partly') kind = night ? 'stars' : '';
    if (kind === 'cloudy') kind = '';
  }
  const dim = night ? 0.42 : { storm: 0.7, rain: 0.82, drizzle: 0.9 }[kind] || 1;
  return { kind, night, dim };
}

const rnd = (a, b) => a + Math.random() * (b - a);
let puff; // a soft white blob, for fog and near snowflakes
function sprite() {
  if (puff) return puff;
  puff = new OffscreenCanvas(256, 256);
  const g = puff.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return puff;
}

// Each makes one layer's drops, flakes…: a function that moves them on by dt seconds and draws them.
const RAIN = { drizzle: 0.45, rain: 1, storm: 1.7 };
const LAYERS = {
  rain(g, W, H, near, amount) {
    const len = near ? 26 : 13, speed = near ? 1150 : 720, slant = 0.13;
    const drops = Array.from({ length: Math.round((W * H * amount) / (near ? 15000 : 7000)) }, () => ({ x: rnd(-40, W), y: rnd(-len, H), s: rnd(0.8, 1.2) }));
    return (dt) => {
      g.strokeStyle = near ? 'rgba(226,238,246,.34)' : 'rgba(214,230,240,.26)';
      g.lineWidth = near ? 1.4 : 1;
      g.beginPath();
      for (const d of drops) {
        d.y += speed * d.s * dt; d.x += speed * d.s * dt * slant;
        if (d.y > H) { d.y = -len; d.x = rnd(-H * slant, W); }
        g.moveTo(d.x, d.y); g.lineTo(d.x - len * slant * d.s, d.y - len * d.s);
      }
      g.stroke();
    };
  },
  snow(g, W, H, near) {
    const flakes = Array.from({ length: Math.round((W * H) / (near ? 22000 : 6500)) }, () => ({ x: rnd(0, W), y: rnd(0, H), r: near ? rnd(3, 7) : rnd(1.2, 2.6), t: rnd(0, 6.3) }));
    return (dt) => {
      g.globalAlpha = near ? 0.85 : 0.75;
      for (const f of flakes) {
        f.t += dt; f.y += (near ? 34 + f.r * 5 : 22 + f.r * 8) * dt; f.x += Math.sin(f.t * 0.8) * 14 * dt + 6 * dt;
        if (f.y > H + 8) { f.y = -8; f.x = rnd(0, W); }
        if (f.x > W + 8) f.x = -8;
        const d = f.r * 2.4;
        g.drawImage(sprite(), f.x - d / 2, f.y - d / 2, d, d);
      }
    };
  },
  fog(g, W, H, near) {
    const banks = Array.from({ length: 6 }, (_, i) => ({ x: (i / 6) * W * 1.6 - W * 0.3, y: near ? rnd(0.72, 1) * H : rnd(0.26, 0.56) * H, w: rnd(0.7, 1.1) * W, h: rnd(0.28, 0.45) * H, v: rnd(7, 16) * (near ? 1.5 : 1) }));
    return (dt) => {
      g.globalAlpha = near ? 0.32 : 0.55;
      for (const b of banks) {
        b.x += b.v * dt;
        if (b.x - b.w / 2 > W) b.x = -b.w / 2;
        g.drawImage(sprite(), b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      }
    };
  },
  stars(g, W, H, near) {
    if (near) return () => {};
    // Fewer lower down, so a photo without hills in front doesn't get stars on the ground.
    const stars = Array.from({ length: Math.round((W * H) / 6500) }, () => { const h = Math.random() ** 1.7 * 0.6; return { x: rnd(0, W), y: h * H, r: rnd(0.5, 1.5), a: rnd(0.35, 1) * (1 - h * 1.5), t: rnd(0, 6.3), v: rnd(0.6, 2.2) }; });
    return (dt) => {
      g.fillStyle = '#fff';
      for (const s of stars) {
        s.t += dt * s.v;
        g.globalAlpha = Math.max(0, s.a * (0.72 + 0.28 * Math.sin(s.t)));
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.3); g.fill();
      }
    };
  },
};
const FPS = { stars: 12, fog: 20 };

/** back, front: the two canvases. Returns show(kind). */
export function createSky(back, front) {
  let kind = '', layers = [], frame = 0, last = 0;
  function build() {
    cancelAnimationFrame(frame);
    layers = [];
    const still = reducedMotion();
    // Rain and snow that hang in the air look broken, so without motion there's none.
    const type = kind in RAIN ? 'rain' : kind, on = !!LAYERS[type] && !(still && (type === 'rain' || type === 'snow'));
    for (const c of [back, front]) {
      c.classList.toggle('on', on);
      c.width = on ? innerWidth : 1; c.height = on ? innerHeight : 1; // also clears it; one sharp-enough pixel per point
      if (on) { const g = c.getContext('2d'); layers.push([g, LAYERS[type](g, c.width, c.height, c === front, RAIN[kind] || 1)]); }
    }
    if (!on) return;
    draw(0);
    if (!still) { last = performance.now(); frame = requestAnimationFrame(step); }
  }
  function draw(dt) {
    for (const [g, paint] of layers) { g.globalAlpha = 1; g.clearRect(0, 0, g.canvas.width, g.canvas.height); paint(dt); }
  }
  function step(now) {
    frame = requestAnimationFrame(step); // Chrome pauses this by itself while the tab is hidden
    const dt = (now - last) / 1000;
    if (dt < 1 / (FPS[kind] || 30) - 0.004) return;
    last = now;
    draw(Math.min(dt, 0.1));
  }
  let sized;
  addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(build, 200); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', build);
  return (next) => { if (next !== kind) { kind = next; build(); } };
}
