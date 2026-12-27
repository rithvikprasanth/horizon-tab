// Chrome's own AI (Gemini Nano), which runs on this computer: nothing you give it is sent anywhere.
// Chrome downloads the model once, a few gigabytes, so that only ever starts after you say yes.
import { uiConfirm } from './ui-dialog.js';
import { tidy } from './cards.js';

const LANG = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
const SUMMARY = { type: 'key-points', format: 'plain-text', length: 'medium', expectedInputLanguages: ['en'], outputLanguage: 'en' };
const MODELS = { cards: ['LanguageModel', LANG], summary: ['Summarizer', SUMMARY] };
export const AI_NEEDS = 'It needs Chrome 138 or newer, 22 GB of free space, and a graphics card with over 4 GB of memory or 16 GB of RAM.';

/** 'available', 'downloadable', 'downloading' or 'unavailable'. */
export async function aiState(use) {
  const [name, options] = MODELS[use];
  return globalThis[name]?.availability(options).catch(() => 'unavailable') ?? 'unavailable';
}

/** Start the model, asking first if Chrome has to download it. Null if you said no. say(text) reports progress. */
async function begin(use, say) {
  const [name, options] = MODELS[use], state = await aiState(use);
  if (state === 'unavailable') throw new Error(`Chrome’s AI can’t run on this computer. ${AI_NEEDS}`);
  if (state !== 'available' && !(await uiConfirm({
    title: 'Download Chrome’s AI model?',
    message: 'Chrome downloads it once, a few gigabytes, and keeps it for every site that uses it. It then works on this computer, and what you give it isn’t sent anywhere.',
    confirmLabel: 'Download',
  }))) return null;
  say(state === 'available' ? 'Starting…' : 'Downloading the AI model…');
  return globalThis[name].create({
    ...options,
    monitor: (m) => m.addEventListener('downloadprogress', (e) => say(e.loaded < 1 ? `Downloading the AI model… ${Math.round(e.loaded * 100)}%` : 'Starting…')),
  });
}

// The model reads a limited amount at once: keep the start of a long text.
async function fit(model, text, share) {
  const room = (model.contextWindow ?? model.inputQuota ?? 4000) * share;
  const size = (t) => (model.measureContextUsage ? model.measureContextUsage(t) : model.measureInputUsage(t));
  let cut = text.slice(0, room * 8); // never that many letters to a token
  for (let n; (n = await size(cut)) > room;) cut = cut.slice(0, Math.floor(cut.length * Math.min(0.9, room / n)));
  return { text: cut, short: cut.length < text.length };
}

const friendly = (e) => (e.message?.startsWith('Chrome’s AI') ? e : new Error('Chrome’s AI couldn’t finish. Try again, or with a shorter text.', { cause: e }));
async function using(use, say, work) {
  let model;
  try {
    model = await begin(use, say);
    return model && await work(model);
  } catch (e) { throw friendly(e); } finally { model?.destroy(); }
}

/** { text, short }: the main points, and whether the page was too long to read all of it. Null if you said no. */
export const summarise = (page, say) => using('summary', say, async (model) => {
  const { text, short } = await fit(model, page, 0.9);
  say('Reading…');
  return { text: (await model.summarize(text)).trim(), short };
});

const CARDS = { type: 'array', maxItems: 12, items: { type: 'object', required: ['q', 'a'], additionalProperties: false, properties: { q: { type: 'string' }, a: { type: 'string' } } } };
/** [{ q, a }] made from a note. Null if you said no. */
export const cardsFrom = (note, say) => using('cards', say, async (model) => {
  const { text } = await fit(model, note, 0.6);
  say('Writing cards…');
  const reply = await model.prompt(`Make study flashcards from the notes below. Use only facts in the notes. Each card has a short question "q" and a short answer "a". Make at most 12.\n\nNotes:\n${text}`, { responseConstraint: CARDS });
  return tidy(JSON.parse(reply));
});
