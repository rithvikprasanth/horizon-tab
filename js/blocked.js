// The page shown instead of a site that's blocked during a Pomodoro focus session.
import * as store from './store.js';
import { blockingTimers } from './focus.js';

async function paint() {
  const ends = blockingTimers((await store.get('state')).state).map((w) => w.data.run.endsAt);
  const over = !ends.length;
  const at = new Date(Math.max(...ends)).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  document.getElementById('title').textContent = over ? 'You can go back now' : 'Focus time';
  document.getElementById('text').textContent = over
    ? 'Your focus session isn’t running any more. Open the site again.'
    : `This site is blocked until ${at}. Pause the Pomodoro to open it sooner.`;
}
paint();
setInterval(paint, 5000);
