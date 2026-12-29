import { readFileSync } from 'node:fs';
import { LAST_STOPS } from '../../src/story/last-word';
import { read } from './reader';
import { expect, test } from 'vitest';
import { fresh, importSave, parse } from '../../src/game/saved';
import { markEnding } from '../../src/story/letters';
import { cardWord, fileCard, newsFromEm } from '../../src/story/return-post';
import { newTale } from '../../src/story/world';

function post() {
  const book = fresh(), t = newTale(book.party[0]!);
  t.ending = 'open';
  t.flags = ['wire-calls', 'loft-directory', 'em-local', 'city-flats', 'drove-one'];
  return { book, t };
}

test('the newest card for each last choice survives a new party without changing the original envelope', () => {
  const { book, t } = post();
  markEnding(book, t);
  expect(fileCard(book, t)).toBeUndefined();
  t.flags.push('last-word-rope');
  const first = fileCard(book, t)!;
  expect(cardWord(first).title).toBe('All together');
  expect(newsFromEm(first).back.join(' ')).toMatch(/Eighth.*pupil/);
  t.flags.pop();
  t.flags.push('last-word-gangway', 'early-brannoch');
  const other = fileCard(book, t)!;
  expect(newsFromEm(other).back.join(' ')).toContain('Brannoch');
  expect(newsFromEm(other).back.join(' ')).toContain('Your pupil');
  t.flags = ['wire-radio', 'loft-quilt', 'em-family', 'city-roof', 'last-word-rope'];
  t.you.name = 'Irene';
  const latest = fileCard(book, t)!;
  const saved = importSave(JSON.stringify(book));
  expect(saved.post.open).toBe(first.to);
  expect(saved.returns).toEqual([latest, other]);
  expect(newsFromEm(saved.returns[0]!).front.join(' ')).toMatch(/Radio Plover.*quilt/);
  expect(newsFromEm(saved.returns[0]!).signed).toBe('Your family,');
});

test('a guest can keep a card without unlocking the host’s Act I envelope', () => {
  const { book, t } = post();
  t.flags.push('last-word-gangway', 'early-pip');
  t.bonds.pip.standing = 'dead';
  const card = fileCard(book, t)!;
  expect(card.guest).toBeUndefined();
  expect(book.endings).toEqual([]);
  expect(importSave(JSON.stringify(book)).returns).toEqual([card]);
});

test('legacy saves need no cards, bad cards are dropped locally and rejected at import', () => {
  const { book, t } = post();
  expect(importSave(JSON.stringify({ ...book, returns: undefined })).returns).toEqual([]);
  t.flags.push('last-word-gangway');
  const c = fileCard(book, t)!;
  for (const returns of [null, {}, [c, null], [c, c], ...[{ word: 'weather' }, { end: 'unknown' }, { to: '' },
    { guest: 'constructor' }, { sign: 'constructor' }, { city: ['flats'] }, { room: 'tower' }, { desk: 'telephone' },
    { drove: 1 }, { car: 'constructor' }, { car: ['dance'] }].map(changes => [c, { ...c, word: 'rope', ...changes }])]) {
    const raw = JSON.stringify({ ...book, returns });
    expect(() => importSave(raw)).toThrow();
    expect(parse(raw).returns).toEqual(Array.isArray(returns) ? [c] : []);
  }
});

test.each(['door', 'ribbon'])('Birdie’s %s makes the return post alongside the news from home', mark => {
  const { book, t } = post();
  t.flags.push('last-word-rope', 'height-' + mark);
  fileCard(book, t);
  const card = importSave(JSON.stringify(book)).returns[0]!;
  expect(newsFromEm(card).back.join(' ')).toMatch(/Eighth.*pupil.*two inches/);
  expect(newsFromEm(card).back.join(' ')).toContain(mark);
  expect(() => importSave(JSON.stringify({ ...book, returns: [{ ...card, height: 'constructor' }] }))).toThrow();
});

test.each([
  ['flock', 'lambs'], ['seed', 'Early Sunday'], ['plates', 'nine pictures of the dog'],
])('Em reports on the %s the work party went back for only after the map changes hands', (load, line) => {
  const { book, t } = post();
  t.flags.push('last-word-rope', 'high-' + load);
  expect(fileCard(book, t)?.hill).toBeUndefined();
  t.flags.push('map-aboard');
  fileCard(book, t);
  const card = importSave(JSON.stringify(book)).returns[0]!;
  expect(card.hill).toBe(load);
  expect(newsFromEm(card).back.join(' ')).toContain(line);
  for (const hill of ['constructor', ['seed'], 1]) {
    expect(() => importSave(JSON.stringify({ ...book, returns: [{ ...card, hill }] }))).toThrow();
  }
});

test.each([
  ['kitchen', 'soup'], ['repairs', 'wedding ring'], ['dance', 'waltz'],
])('the %s car travels in Em’s mail beside the news from the hill', (car, news) => {
  const { book, t } = post();
  t.flags.push('last-word-rope', 'high-seed', 'map-aboard', 'car-' + car);
  expect(fileCard(book, t)?.car).toBeUndefined();
  t.flags.push('relief-shift');
  fileCard(book, t);
  const saved = importSave(JSON.stringify(book)).returns[0]!;
  expect(saved.car).toBe(car);
  const message = newsFromEm(saved).back.join(' ');
  expect(message).toContain('Early Sunday');
  expect(message).toContain(news);
});

test.each([
  ['kitchen', 'soup stone'], ['dance', 'waltz'], ['repairs', 'wedding ring'],
])('a yellow stowaway changes the %s story on the back of the card', (car, scene) => {
  const { book, t } = post();
  t.flags.push('last-word-rope', 'car-' + car, 'yellow-dog');
  expect(fileCard(book, t)?.dog).toBeUndefined();
  t.flags.push('relief-shift');
  fileCard(book, t);
  const saved = importSave(JSON.stringify(book)).returns[0]!;
  expect(saved.dog).toBe(true);
  expect(newsFromEm(saved).back.at(-1)).toContain(scene);
  expect(newsFromEm(saved).back.at(-1)).toContain('yellow dog');
  for (const change of [{ car: undefined }, { dog: 1 }, { dog: 'true' }]) {
    expect(() => importSave(JSON.stringify({ ...book, returns: [{ ...saved, ...change }] }))).toThrow();
  }
});

for (const [mate, first, second, line, alternate] of [
  ['maren', 'press', 'sow', 'regulations', 'footprints'],
  ['brannoch', 'cold', 'refill', 'tea leaf', 'two sugars'],
  ['grukka', 'count', 'sneeze', 'six', 'thunder'],
  ['pip', 'keep', 'wind', 'receipt', 'three inches'],
  ['fizzwick', 'rest', 'play', 'applause', 'elbow'],
  ['ilyrene', 'kiss', 'weather', 'six', 'umbrella'],
] as const) {
  test(mate + ' slips a note into the birthday post, even if the hero is stuck on the train', () => {
    const { book, t } = post();
    t.ending = 'seated';
    t.flags.push('last-word-births', 'early-' + mate);
    expect(newsFromEm(fileCard(book, t)!).enclosure).toBeUndefined();
    for (const [key, phrase] of [[first, line], [second, alternate]] as const) {
      t.flags.push('hour-' + key);
      fileCard(book, t);
      const saved = importSave(JSON.stringify(book));
      expect(saved.returns).toHaveLength(1);
      const card = saved.returns[0]!;
      expect(card.hour).toBe(key);
      expect(newsFromEm(card).enclosure?.text.toLowerCase()).toContain(phrase);
      expect(newsFromEm(card).enclosure?.from.toLowerCase()).toBe(mate);
      t.flags.pop();
    }
  });
}

test('an enclosure cannot belong to a different guest, or to nobody', () => {
  const { book, t } = post();
  t.flags.push('last-word-gangway', 'early-ilyrene', 'hour-kiss');
  const card = fileCard(book, t)!;
  for (const invalid of [{ guest: 'maren' }, { guest: undefined }, { hour: 'wind' }, { hour: 'constructor' }, { hour: ['kiss'] }]) {
    const raw = JSON.stringify({ ...book, returns: [{ ...card, ...invalid }] });
    expect(parse(raw).returns).toEqual([]);
    expect(() => importSave(raw)).toThrow();
  }
});

test('Em sends the birthday news when another promise takes the last window', () => {
  for (const [promise, words] of [
    ['bring-game', 'My bean got out'], ['bring-recipe', 'twenty'], ['bring-flame', 'two goes'],
  ] as const) {
    const { book, t } = post();
    t.flags.push('last-word-rope', 'ball-game-glasshouse', promise);
    const told = fileCard(book, t)!;
    expect(newsFromEm(told).back.join(' ')).not.toContain(words);
    for (const flag of ['early-maren', 'send-sign']) {
      t.flags.push(flag);
      fileCard(book, t);
      const card = importSave(JSON.stringify(book)).returns[0]!;
      expect(newsFromEm(card).back.join(' ')).toContain(words);
      t.flags.pop();
    }
    expect(() => importSave(JSON.stringify({ ...book, returns: [{ ...told, supper: 'constructor' }] }))).toThrow();
  }
});

test('both ways home honor the last seat in a pre-expansion save', async () => {
  const book = importSave(readFileSync('docs/audit/last-seat-before.json', 'utf8'));
  const ways = LAST_STOPS.exchange.ways;
  for (const way of ways) {
    const result = await read(802, {
      afterActOne: book.tale!, quit: 0.17,
      lean: choices => ways.every(w => choices.some(c => c.id === w.id)) ? way.id : undefined,
    });
    expect(result.problems).toEqual([]);
    expect(result.lines).toContain(way.answer);
    expect(result.tale).toMatchObject({ ending: 'exchange', level: 10, bonds: { maren: { standing: 'dead' } } });
    expect(fileCard(book, result.tale)).toMatchObject({ word: way.id, to: 'Bess Merrow' });
  }
  const restored = importSave(JSON.stringify(book));
  expect(restored.returns.map(card => cardWord(card).title)).toEqual(['Yours to say', 'The brass plate']);
  expect(restored.tale?.level).toBe(4);
});
