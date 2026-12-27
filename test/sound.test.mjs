import assert from 'node:assert';
import { SOUNDS, makeSound } from '../js/sound-synth.js';
const rate = 22050;
for (const [kind] of SOUNDS) {
  const s = makeSound(kind, rate, 12);
  assert.equal(s.length, rate * 12);
  assert(s.every((x) => Number.isFinite(x) && Math.abs(x) <= 1), kind + ': in range');
  const rms = (a) => Math.sqrt(a.reduce((n, x) => n + x * x, 0) / a.length);
  assert(rms(s) > 0.08 && rms(s) < 0.2, kind + ': audible, same loudness');
  for (let i = 0; i < 12; i++) assert(rms(s.subarray(i * rate, (i + 1) * rate)) > 0.01, `${kind}: no silent second ${i}`);
  // The loop's join is no bigger a jump than the sound makes anyway.
  let jump = 0;
  for (let i = 1; i < s.length; i++) jump = Math.max(jump, Math.abs(s[i] - s[i - 1]));
  assert(Math.abs(s[0] - s.at(-1)) <= jump, kind + ': no click at the join');
}
console.log('ok');
