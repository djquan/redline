import { firstName } from '../story/companions';
import { ENCLOSURES, LAST_WORD, UNDER_SEAT } from '../story/enclosures';
import type { ChapterLog } from '../story/history';
import { transcript } from './recap';
import { CALLS } from '../story/radio';
import { ENDINGS } from '../story/finale';
import { CHANNELS, LETTERS, type CarriedLetter, type Delivery, type Post, isEnding } from '../story/letters';
import { h } from './dom';
import { postBox } from './return-post';

export function journeyTicket(delivery: Delivery, found: number) {
  const { id, passenger, first, to, reply } = delivery;
  return h('div', { class: 'journey-ticket' },
    h('div', { class: 'journey-face' },
      h('div', {}, h('small', {}, first ? 'New ending' : 'Return trip', ' · ', `${found} of ${Object.keys(ENDINGS).length} found`),
        h('strong', {}, ENDINGS[id]), h('span', {}, passenger)),
      h('b', {}, 'Red Line', h('span', {}, '8:47'))),
    !first && to !== passenger ? h('div', { class: 'journey-note' }, 'Original letter addressed to ', h('b', {}, to), '.') : null,
    delivery.enclosure ? h('div', { class: 'journey-note' }, 'Enclosed · ', h('b', {}, delivery.enclosure)) : null,
    reply ? h('div', { class: 'journey-note' }, 'New reply filed with ', h('b', {}, ENDINGS[reply.id]), '.') : null);
}

/** The outsides of unclaimed envelopes don't give away an ending. */
export function letters(book: Post, back: () => void, addressed: string | null | undefined, carry: (letter: CarriedLetter) => void, last: ChapterLog[], showPost = false) {
  const ids = Object.keys(LETTERS).filter(isEnding);
  const replies = ids.reduce((n, id) => n + CHANNELS.filter(c => book.replies[id]?.[c]).length, 0);
  const paper = h('article', { 'aria-live': 'polite', tabIndex: -1 });
  const box = h('ol', { 'aria-label': 'Pigeonholes' });
  const root = h('section', { class: 'screen depot' },
    h('div', { class: 'post-office' },
      h('header', { class: 'head' }, h('h1', {}, 'Dead Letters'), h('button', { 'data-back': true, onclick: back }, 'Main menu')),
      h('p', {}, `${book.endings.length} of ${ids.length} delivered · ${replies} of ${ids.length * CHANNELS.length} replies. `, book.endings.length < ids.length ? 'Ask for a clue on any sealed letter.' : 'Nothing left on the shelf.'),
      postBox(book.returns, showPost),
      h('div', { class: 'sorting' }, box, paper), transcript(last)?.log));
  function read(id: keyof typeof LETTERS) {
    const mail = LETTERS[id], seen = book.endings.includes(id);
    box.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(ids[i] === id)));
    paper.dataset.open = seen ? id : 'sealed';
    paper.replaceChildren(h('div', { class: 'postmark' }, 'Red Line', h('b', {}, '8:47')),
      h('small', {}, seen ? 'Forwarded' : 'Undelivered'),
      h('h2', {}, seen ? ENDINGS[id] : 'A clue'),
      seen ? h('p', { class: 'address' }, 'To ', book.post[id] ?? 'the passenger') : '',
      ...(seen ? mail.body : [mail.clue]).map(text => h('p', {}, text)),
      seen ? h('footer', {}, mail.from) : '');
    if (!seen) return;
    const enclosure = book.enclosures?.[id], slip = ENCLOSURES[id];
    if (enclosure && slip) paper.append(h('aside', { class: 'enclosure', tabIndex: -1 },
      h('small', {}, slip.title), h('b', {}, 'For ' + enclosure), h('p', {}, slip.body), h('p', {}, slip.hint)));
    else if (slip) paper.append(h('p', { class: 'postscript' }, 'P.S. ' + slip.clue));
    const farewell = id === 'exchange' && book.farewell;
    if (farewell) paper.append(h('aside', { class: 'enclosure', tabIndex: -1 },
      h('small', {}, UNDER_SEAT), h('b', {}, `From ${firstName(farewell.from)} to ${farewell.to}`), h('p', {}, LAST_WORD[farewell.from])));
    const slips = book.replies[id];
    const card = h('section', { class: 'reply-slip' }, h('small', {}, 'Below the Dial · Studio B'));
    for (const channel of CHANNELS) {
      const hero = slips?.[channel];
      if (hero) card.append(h('p', { 'data-reply': channel, tabIndex: -1 }, h('b', {}, `${channel === 'line' ? 'Private call' : 'On air'} · ${hero}`), h('br'), CALLS[id][channel]));
    }
    if (slips?.air && slips.line) {
      card.append(h('aside', { class: 'after-hours' }, h('small', {}, 'After hours · A note from Lou'), h('p', {}, CALLS[id].after)));
    } else {
      const missing = slips?.air ? 'make a private call' : slips?.line ? 'go on the air' : 'answer in private or go on the air';
      card.append(h('p', {}, `On your second night at the Siding, ${missing}. Collect both replies to read Lou’s last note.`));
    }
    card.append(
      h('button', { 'data-carry': id, onclick: () => carry({ id, to: book.post[id] ?? 'the passenger', ...(enclosure && { enclosure }), ...(farewell && { farewell }) }) }, 'Bring this letter into a new story'));
    paper.append(card);
  }
  for (const [i, id] of ids.entries()) {
    const seen = book.endings.includes(id);
    const slip = book.replies[id];
    const response = slip?.line && slip.air ? 'Both replies' : slip?.line ? 'Private call' : slip?.air ? 'On air' : 'Unanswered';
    const stamp = book.enclosures?.[id] || (id === 'exchange' && book.farewell) ? response + ' · Enclosed' : response;
    box.append(h('li', {}, h('button', {
      ...(seen && { 'aria-description': stamp }),
      'data-letter': seen ? id : 'sealed', 'aria-label': seen ? ENDINGS[id] : `Clue for sealed letter ${i + 1}`,
      onclick: () => { read(id); paper.scrollIntoView({ block: 'nearest' }); },
    }, h('span', {}, `0${i + 1}`), seen ? h('div', {}, ENDINGS[id], h('small', {}, stamp)) : 'Ask for a clue')));
  }
  const first = addressed ?? book.endings.at(-1);
  if (isEnding(first)) read(first);
  return root;
}
