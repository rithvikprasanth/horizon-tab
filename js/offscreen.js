// Plays the focus sound, so it keeps going after you leave the new tab. js/background.js opens and closes
// this hidden page and tells it what to play: { sound: { kind, volume } }, or { sound: null } to fade out.
import { makeSound } from './sound-synth.js';

let ctx, gain, source, playing;
function play({ kind, volume }) {
  if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); }
  if (kind !== playing) {
    playing = kind;
    source?.stop();
    const data = makeSound(kind, ctx.sampleRate), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    source = ctx.createBufferSource();
    Object.assign(source, { buffer, loop: true });
    source.connect(gain);
    source.start();
  }
  gain.gain.setTargetAtTime((volume / 100) ** 2 * 1.6, ctx.currentTime, 0.25); // squared: closer to how loud it seems
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || msg?.sound === undefined) return;
  if (msg.sound) { play(msg.sound); reply({ state: ctx.state }); return; }
  gain?.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  setTimeout(() => reply({}), 350);
  return true; // answers once it has faded
});
