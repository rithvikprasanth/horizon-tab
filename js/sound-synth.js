// Focus sounds, made from noise on this computer (no audio files, nothing downloaded).
// makeSound() returns one stretch of sound whose end runs into its start, so it can loop.
export const SOUNDS = [['rain', 'Rain'], ['waves', 'Waves'], ['cafe', 'Café'], ['brown', 'Brown']];

const lowpass = (hz, rate) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / rate); let y = 0; return (x) => (y += a * (x - y)); };
const bandpass = (rate) => {
  let b0 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const f = (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  f.tune = (hz, q) => { const w = (2 * Math.PI * hz) / rate, al = Math.sin(w) / (2 * q), a0 = 1 + al; b0 = al / a0; a1 = (-2 * Math.cos(w)) / a0; a2 = (1 - al) / a0; };
  return f;
};
const brown = (rnd) => { let y = 0; return () => (y = (y + 0.02 * (rnd() * 2 - 1)) / 1.02) * 3.5; };

const MAKERS = {
  brown(out, rate, rnd) { const b = brown(rnd); for (let i = 0; i < out.length; i++) out[i] = b(); },
  // A steady hiss with single drops on top.
  rain(out, rate, rnd) {
    const hi = lowpass(4500, rate), hi2 = lowpass(4500, rate), lo = lowpass(500, rate), low = brown(rnd), drop = bandpass(rate);
    let level = 0;
    for (let i = 0; i < out.length; i++) {
      const h = hi2(hi(rnd() * 2 - 1));
      if (rnd() < 45 / rate) { level = 0.4 + rnd() * 1.6; drop.tune(1200 + rnd() * 3200, 3); }
      level *= 1 - 90 / rate;
      out[i] = 0.9 * (h - lo(h)) + 0.35 * low() + drop((rnd() * 2 - 1) * level);
    }
  },
  // Swells of 9 to 13 seconds, brighter at the top of each one.
  waves(out, rate, rnd) {
    const deep = brown(rnd), soft = lowpass(900, rate), foam = lowpass(5000, rate);
    let at = 0, len = rate * 10;
    for (let i = 0; i < out.length; i++) {
      if (at >= len) { at = 0; len = rate * (9 + rnd() * 4); }
      const p = at++ / len, swell = p < 0.4 ? (p / 0.4) ** 2 : ((1 - p) / 0.6) ** 1.6;
      const n = rnd() * 2 - 1;
      out[i] = 0.35 * deep() + soft(n) * (0.25 + 1.3 * swell) + 0.35 * foam(n) * swell * swell;
    }
  },
  // Many people talking too far away to make out, and a cup now and then.
  cafe(out, rate, rnd) {
    for (let v = 0; v < 12; v++) {
      const base = 95 + rnd() * 130, loud = 0.3 + rnd() * 0.7, f1 = bandpass(rate), f2 = bandpass(rate);
      let phase = 0, hz = base, level = 0, want = 0, left = 0;
      for (let i = 0; i < out.length; i++) {
        if (left-- <= 0) { // the next syllable, or a pause
          left = rate * (0.09 + rnd() * 0.2);
          want = rnd() < 0.28 ? 0 : loud * (0.4 + rnd() * 0.6);
          if (rnd() < 0.05) { want = 0; left = rate * (0.6 + rnd() * 2); }
          hz = base * (0.88 + rnd() * 0.3);
          f1.tune(300 + rnd() * 500, 5); f2.tune(900 + rnd() * 1300, 7);
        }
        level += (want - level) * (25 / rate);
        phase = (phase + hz / rate) % 1;
        const x = (2 * phase - 1) * level + (rnd() * 2 - 1) * level * 0.15;
        out[i] += f1(x) + 0.55 * f2(x);
      }
    }
    const room = brown(rnd), soften = lowpass(2600, rate);
    for (let i = 0; i < out.length; i++) out[i] = soften(out[i]) + 0.35 * room();
    for (let at = rate * 2; at < out.length; at += rate * (2.5 + rnd() * 6)) { // cups
      const hz = 2300 + rnd() * 2200, loud = 0.05 + rnd() * 0.12;
      for (let i = Math.floor(at), t = 0; t < 0.25 && i < out.length; i++, t += 1 / rate) out[i] += loud * Math.exp(-t * 28) * (Math.sin(2 * Math.PI * hz * t) + 0.5 * Math.sin(2 * Math.PI * hz * 2.76 * t));
    }
  },
};

export function makeSound(kind, rate = 44100, secs = 30, rnd = Math.random) {
  const n = rate * secs, over = rate * 2, raw = new Float32Array(n + over);
  (MAKERS[kind] || MAKERS.brown)(raw, rate, rnd);
  const out = raw.slice(0, n);
  for (let i = 0; i < over; i++) { const p = (i / over) * Math.PI / 2; out[i] = raw[i] * Math.sin(p) + raw[n + i] * Math.cos(p); }
  let sum = 0;
  for (const x of out) sum += x * x;
  const k = 0.13 / Math.sqrt(sum / n); // the same loudness for each kind
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * k); // and a soft ceiling
  return out;
}
