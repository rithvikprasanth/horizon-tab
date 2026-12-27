// Flashcards: a deck you go through a few cards at a time. One you get wrong comes back the same day,
// one you know waits longer each time (js/cards.js). Cards are typed in, or made from a note.
import { dayKey, dueLabel } from './timefmt.js';
import { dueCards, answer, nextUp, parseCards, fresh } from './cards.js';
import { listNotes, titleOf } from './notes.js';
import { aiState, cardsFrom } from './ai.js';

const uid = () => Math.random().toString(36).slice(2, 10);
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="14" height="11.5" rx="2.5"/><path d="M7 4.5h11.5A2.5 2.5 0 0 1 21 7v8.5M7.5 13.5h6"/></svg>';
const some = (n) => `${n} card${n === 1 ? '' : 's'}`;
const PLUS = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>';
const LIST = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M5 7h14M5 12h14M5 17h14"/></svg>';

const add = (d, found) => { const cards = fresh(d.cards, found).map((c) => ({ id: uid(), ...c })); d.cards.push(...cards); return cards; };
const without = (cards) => (now) => { now.cards = now.cards.filter((c) => !cards.some((x) => x.id === c.id)); };

export const cardWidgets = {
  cards: {
    name: 'Flashcards',
    description: 'A deck that brings back the cards you get wrong sooner. Type cards in, or make them from a note.',
    icon: ICON,
    hideName: true,
    size: '4x2',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ title: 'Flashcards', cards: [] }),
    // Asked before the widget is removed (js/widgets.js)
    removing: (w) => w.data.cards.length && `Its ${some(w.data.cards.length)} ${w.data.cards.length === 1 ? 'is' : 'are'} removed too.`,
    mount(body, w, api) {
      const d = w.data;
      d.cards = d.cards || [];
      body.innerHTML = `
        <div class="fc">
          <div class="fc-head"><b></b><span role="status"></span><button type="button" class="fc-new" aria-label="Add cards" title="Add cards">${PLUS}</button><button type="button" class="fc-all" aria-label="All cards" title="All cards">${LIST}</button></div>
          <div class="fc-main"></div>
        </div>`;
      const main = body.querySelector('.fc-main'), count = body.querySelector('.fc-head span');
      body.querySelector('.fc-head b').textContent = d.title;
      let view = 'study';
      const go = (next, ...args) => { view = next; views[next](...args); };
      const toggle = (v) => () => go(view === v ? 'study' : v);
      body.querySelector('.fc-new').addEventListener('click', toggle('add'));
      body.querySelector('.fc-all').addEventListener('click', toggle('all'));
      const tally = () => { const n = dueCards(d.cards).length; count.textContent = n ? `${n} to go` : ''; };

      const views = {
        study({ focus = false } = {}) {
          tally();
          const card = dueCards(d.cards)[0];
          if (!card) {
            const next = nextUp(d.cards);
            main.innerHTML = '<div class="fc-none"><p></p><button type="button" class="fc-btn">Add cards</button></div>';
            main.querySelector('p').textContent = next ? `All done for today. ${some(next.n)} ${dueLabel(next.day).toLowerCase() === 'tomorrow' ? 'tomorrow' : `on ${dueLabel(next.day)}`}.` : 'Add a question and its answer to start.';
            main.querySelector('button').addEventListener('click', () => go('add'));
            return;
          }
          main.innerHTML = '<div class="fc-card" aria-live="polite"><p class="fc-q"></p><p class="fc-a" hidden></p></div><div class="fc-foot"><button type="button" class="fc-btn fc-show">Show answer</button></div>';
          main.querySelector('.fc-q').textContent = card.q;
          const show = main.querySelector('.fc-show');
          show.addEventListener('click', () => {
            const a = main.querySelector('.fc-a');
            a.textContent = card.a;
            a.hidden = false;
            a.parentNode.scrollTop = a.offsetTop - a.parentNode.offsetTop; // on a short widget the answer starts below the edge
            main.querySelector('.fc-foot').innerHTML = '<button type="button" class="fc-btn fc-again">Again</button><button type="button" class="fc-btn fc-knew">Knew it</button>';
            for (const [cls, knew] of [['.fc-again', false], ['.fc-knew', true]]) {
              main.querySelector(cls).addEventListener('click', () => { answer(card, knew); api.save(); go('study', { focus: true }); });
            }
            main.querySelector('.fc-knew').focus({ preventScroll: true });
          });
          if (focus) show.focus({ preventScroll: true }); // Space goes on through the deck
        },
        add(card) {
          tally();
          main.innerHTML = '<form class="fc-form"><textarea class="fc-front" rows="1" maxlength="600" placeholder="Question" aria-label="Question"></textarea><textarea class="fc-back" rows="1" maxlength="600" placeholder="Answer" aria-label="Answer"></textarea><div class="fc-foot"><button type="button" class="fc-btn fc-done">Done</button><button type="submit" class="fc-btn fc-knew"></button></div></form>';
          const form = main.querySelector('form'), front = main.querySelector('.fc-front'), back = main.querySelector('.fc-back');
          front.value = card?.q || ''; back.value = card?.a || '';
          form.querySelector('[type=submit]').textContent = card ? 'Save' : 'Add';
          form.querySelector('.fc-done').addEventListener('click', () => go(card ? 'all' : 'study'));
          form.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); go(card ? 'all' : 'study'); }
            if (e.key !== 'Enter' || e.shiftKey) return; // Shift+Enter starts a new line
            e.preventDefault();
            if (e.target === front) back.focus(); else form.requestSubmit();
          });
          form.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = front.value.trim(), a = back.value.trim();
            if (!q || !a) return (q ? back : front).focus();
            if (card) Object.assign(d.cards.find((c) => c.id === card.id) || {}, { q, a });
            else d.cards.push({ id: uid(), q, a });
            api.save();
            go(card ? 'all' : 'add');
          });
          front.focus({ preventScroll: true });
        },
        all() {
          tally();
          if (!d.cards.length) return go('study');
          main.innerHTML = '<ul class="fc-list"></ul>';
          main.firstChild.append(...d.cards.map((c) => {
            const li = document.createElement('li');
            li.innerHTML = '<button type="button" class="fc-edit"><b></b><small></small></button><button type="button" class="fc-del">×</button>';
            li.querySelector('b').textContent = c.q;
            li.querySelector('small').textContent = c.a;
            li.querySelector('.fc-edit').title = 'Edit this card';
            li.querySelector('.fc-edit').addEventListener('click', () => go('add', c));
            const del = li.querySelector('.fc-del');
            del.setAttribute('aria-label', `Delete ${c.q}`);
            del.addEventListener('click', () => {
              const at = d.cards.indexOf(c);
              d.cards = d.cards.filter((x) => x !== c);
              api.save(); go('all');
              api.undo('Card deleted', (now) => now.cards.splice(at, 0, c));
            });
            return li;
          }));
        },
      };
      go('study');
      // A new day brings cards back, but never in the middle of one.
      let day = dayKey();
      const timer = setInterval(() => {
        if (!body.isConnected) return clearInterval(timer);
        if (day !== dayKey() && view === 'study' && !main.querySelector('.fc-again')) { day = dayKey(); go('study'); }
      }, 60000);
    },
    settings: (w, { undo }) => [
      { label: 'Deck name', text: true, max: 32, placeholder: 'Flashcards', get: () => w.data.title, set: (v) => { w.data.title = v || 'Flashcards'; } },
      { label: 'Make cards from a note', hint: 'Lines like “term :: meaning”, or “Q: …” with “A: …” under it', custom: (box, changed) => fromNote(box, w.data, changed, undo) },
      { actions: [{ label: 'Start over', title: 'Every card is new again', disabled: () => !w.data.cards.some((c) => c.seen), run: () => { for (const c of w.data.cards) { delete c.step; delete c.due; delete c.seen; } } }] },
    ],
  },
};

// Settings → Make cards from a note: pick one, look at the cards found, then add them.
async function fromNote(box, d, changed, undo) {
  box.innerHTML = '<select class="w-input fc-note" aria-label="Note"></select><p class="w-menu-note" role="status"></p><ul class="fc-found"></ul><div class="s-row w-actions"><button type="button" class="w-menu-btn fc-add"></button><button type="button" class="w-menu-btn fc-ai" hidden>Write cards with AI</button></div>';
  const $ = (s) => box.querySelector(s), pick = $('select'), say = (t) => { $('p').textContent = t; };
  const notes = (await listNotes()).filter((n) => n.body.trim());
  let found = [];
  const show = (cards, none) => {
    found = fresh(d.cards, cards);
    say(found.length ? `${some(found.length)} to add` : cards.length ? 'These cards are already in the deck.' : none);
    $('.fc-found').replaceChildren(...found.map((c) => Object.assign(document.createElement('li'), { textContent: `${c.q} — ${c.a}` })));
    $('.fc-add').textContent = found.length ? `Add ${some(found.length)}` : 'Add';
    $('.fc-add').disabled = !found.length;
  };
  if (!notes.length) { pick.hidden = true; show([], 'You have no notes yet. Write one in Notes first.'); return; }
  pick.append(...notes.map((n) => new Option(titleOf(n), n.id)));
  const note = () => notes.find((n) => n.id === pick.value);
  const read = () => show(parseCards(note().body), 'No cards written in this note yet.');
  pick.addEventListener('change', read);
  $('.fc-add').addEventListener('click', () => { const cards = add(d, found); changed(); undo(`${some(cards.length)} added`, without(cards)); read(); });
  read();
  const ai = $('.fc-ai');
  ai.hidden = await aiState('cards') === 'unavailable';
  ai.title = 'Uses the AI built into Chrome, on this computer';
  ai.addEventListener('click', async () => {
    const from = note();
    ai.disabled = pick.disabled = true;
    try {
      const cards = await cardsFrom(`${from.title}\n${from.body}`, say);
      if (cards) { show(cards, 'The AI found nothing to make cards from.'); if (found.length) say(`${some(found.length)} written by AI. Check them, then add.`); } else read();
    } catch (e) { say(e.message); }
    ai.disabled = pick.disabled = false;
  });
}
