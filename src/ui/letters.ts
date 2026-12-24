import { CALLS } from '../story/radio';
import { ENDINGS } from '../story/finale';
import { CHANNELS, LETTERS, type CarriedLetter, type Post, isEnding } from '../story/letters';
import { h } from './dom';

/** The outsides of unclaimed envelopes don't give away an ending. */
export function letters(book: Post, back: () => void, addressed: string | null | undefined, carry: (letter: CarriedLetter) => void) {
  const ids = Object.keys(LETTERS).filter(isEnding);
  const paper = h('article', { 'aria-live': 'polite', tabIndex: -1 });
  const box = h('ol', { 'aria-label': 'Pigeonholes' });
  const root = h('section', { class: 'screen depot' },
    h('div', { class: 'post-office' },
      h('header', { class: 'head' }, h('h1', {}, 'Dead Letters'), h('button', { 'data-back': true, onclick: back }, 'Main menu')),
      h('p', {}, `${book.endings.length} of ${ids.length} delivered. `, book.endings.length < ids.length ? 'Ask for a clue on any sealed letter.' : 'Nothing left on the shelf.'),
      h('div', { class: 'sorting' }, box, paper)));
  function read(id: keyof typeof LETTERS) {
    const mail = LETTERS[id], seen = book.endings.includes(id);
    for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.letter === id));
    paper.dataset.open = seen ? id : 'sealed';
    paper.replaceChildren(h('div', { class: 'postmark' }, 'Red Line', h('b', {}, '8:47')),
      h('small', {}, seen ? 'Forwarded' : 'Undelivered'),
      h('h2', {}, seen ? ENDINGS[id] : 'A clue'),
      seen ? h('p', { class: 'address' }, 'To ', book.post[id] ?? 'the passenger') : '',
      ...(seen ? mail.body : [mail.clue]).map(text => h('p', {}, text)),
      seen ? h('footer', {}, mail.from) : '');
    if (!seen) return;
    const slips = book.replies[id];
    const card = h('section', { class: 'reply-slip' }, h('small', {}, 'Below the Dial · Studio B'));
    for (const channel of CHANNELS) {
      const hero = slips?.[channel];
      if (hero) card.append(h('p', {}, h('b', {}, `${channel === 'line' ? 'Private call' : 'On air'} · ${hero}`), h('br'), CALLS[id][channel]));
    }
    card.append(h('p', {}, 'Start a new story with this letter. On your second night at the Siding, answer in private or go on the air.'),
      h('button', { 'data-carry': id, onclick: () => carry({ id, to: book.post[id] ?? 'the passenger' }) }, 'Bring this letter into a new story'));
    paper.append(card);
  }
  for (const [i, id] of ids.entries()) {
    const seen = book.endings.includes(id);
    box.append(h('li', {}, h('button', {
      'data-letter': seen ? id : 'sealed', 'aria-label': seen ? ENDINGS[id] : `Clue for sealed letter ${i + 1}`,
      onclick: () => { read(id); paper.scrollIntoView({ block: 'nearest' }); },
    }, h('span', {}, `0${i + 1}`), seen ? ENDINGS[id] : 'Ask for a clue')));
  }
  const first = addressed ?? book.endings.at(-1);
  if (isEnding(first)) read(first);
  return root;
}
