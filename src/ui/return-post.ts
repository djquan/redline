import { ENDINGS } from '../story/finale';
import { cardWord, newsFromEm, type ReturnCard } from '../story/return-post';
import { SERVICES } from '../story/services';
import { h } from './dom';

export function fromEm(card: ReturnCard, full = false) {
  const note = newsFromEm(card);
  const word = cardWord(card);
  return h('section', { class: 'return-post', 'data-post': card.word },
    h('div', { class: 'post-sky', role: 'img', 'aria-label': 'Union Market under a full moon' }),
    h('div', { class: 'post-sheet' },
      h('div', { class: 'post-head' }, h('b', {}, 'Union Market'), h('span', {}, SERVICES[card.desk].name)),
      h('p', { class: 'post-to' }, 'Dear ' + card.to + ','),
      note.front.map(text => h('p', {}, text)),
      h('div', { class: 'post-sign' }, note.signed, ' ', h('b', {}, 'Em')),
      full && h('div', { class: 'post-back' },
        h('p', {}, h('b', {}, 'P.S. '), note.back[0]), note.back.slice(1).map(line => h('p', {}, line))),
      full && note.enclosure && h('aside', { class: 'hour-note', 'data-from': card.guest },
        note.enclosure.text, h('b', {}, note.enclosure.from)),
      h('div', { class: 'post-foot' }, h('span', {}, '8:47 · ' + ENDINGS[card.end]), h('b', {}, '10:11 · ' + word.title)),
      full && h('div', { class: 'post-memory' }, h('b', {}, word.text), h('p', {}, word.answer))));
}

/** Cards belong to the reader even when a friend hosted the last chapter. */
export function postBox(cards: ReturnCard[], open: boolean) {
  if (!cards.length) return null;
  const body = h('div', { class: 'post-stack', 'aria-live': 'polite' });
  const page = h('span');
  let index = 0;
  function read(i: number) {
    index = (i + cards.length) % cards.length;
    body.replaceChildren(fromEm(cards[index]!, true));
    page.textContent = (index + 1) + ' of ' + cards.length;
  }
  read(0);
  return h('details', { class: 'night-mail', open },
    h('summary', {}, 'Postcards from Em', h('span', {}, String(cards.length))),
    cards.length > 1 && h('div', { class: 'post-nav' },
      h('button', { onclick: () => read(index - 1) }, 'Previous'), page,
      h('button', { onclick: () => read(index + 1) }, 'Next')),
    body);
}
