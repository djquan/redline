import { test, expect } from 'vitest';
import { fresh, importSave, parse } from '../../src/game/saved';
import { ENDINGS } from '../../src/story/finale';
import { LETTERS, markEnding } from '../../src/story/letters';
import { newTale } from '../../src/story/world';

test('each ending has its own delivery and spoiler-free envelope', () => {
  expect(Object.keys(LETTERS).sort()).toEqual(Object.keys(ENDINGS).sort());
  const mail = Object.values(LETTERS);
  expect(new Set(mail.map(l => l.from)).size).toBe(mail.length);
  expect(mail.every(l => l.clue.length && l.body.length > 1)).toBe(true);
});
test('the first name on a letter survives a second reading and a round trip', () => {
  const s = fresh(), tale = newTale(s.party[0]!);
  markEnding(s, tale);
  expect(s.endings).toEqual([]);
  tale.ending = 'open';
  markEnding(s, tale);
  tale.you.name = 'Tam';
  markEnding(s, tale);
  expect(s.endings).toEqual(['open']);
  expect(importSave(JSON.stringify(s)).post).toEqual({ open: s.party[0]!.name });
});
test('a save from before the post office keeps its endings and gains no invented names', () => {
  const s = { ...fresh(), endings: ['open', 'dark'], post: undefined };
  const old = importSave(JSON.stringify(s));
  expect(old.post).toEqual({});
  expect(old.endings).toEqual(s.endings);
});
test('unknown, repeated or misaddressed letters do not inflate the collection', () => {
  const raw = JSON.stringify({ ...fresh(), endings: ['dark', 'unknown', 'dark', 'constructor'], post: { open: 'Wrong stop', dark: 'Pip' } });
  expect(parse(raw).endings).toEqual(['dark']);
  expect(parse(raw).post).toEqual({ dark: 'Pip' });
  expect(() => importSave(raw)).toThrow();
});

test('replying on the way to a familiar ending keeps the first signature on each channel', () => {
  const book = fresh(), tale = newTale(book.party[0]!, { id: 'open', to: 'Min' });
  tale.ending = 'open';
  book.endings.push('open');
  book.post.open = 'Min';
  tale.flags.push('radio-line');
  tale.you.name = 'Elsie';
  markEnding(book, tale);
  tale.you.name = 'Flo';
  markEnding(book, tale);
  tale.flags = ['radio-air'];
  markEnding(book, tale);
  expect(importSave(JSON.stringify(book)).replies).toEqual({ open: { line: 'Elsie', air: 'Flo' } });
  expect(book.post).toEqual({ open: 'Min' });
});

test('a guest cannot unlock a sealed letter by answering the host’s call', () => {
  const book = fresh(), tale = newTale(book.party[0]!, { id: 'dark', to: 'Min' });
  tale.ending = 'dean';
  tale.flags.push('radio-air');
  markEnding(book, tale);
  expect(book.replies).toEqual({});
  expect(book.endings).toEqual(['dean']);
});

test('old saves need no reply book, invalid replies are salvaged locally and rejected on import', () => {
  const old = { ...fresh(), replies: undefined, endings: ['dark'] };
  expect(importSave(JSON.stringify(old)).replies).toEqual({});
  for (const replies of [{ dark: { line: ' ' } }, { dean: { line: 'Ada' } }, { dark: { air: 'Pip', other: 'Dan' } }, { dark: null }, [], { dark: {} }]) {
    const raw = JSON.stringify({ ...old, replies });
    expect(parse(raw).replies).toEqual('dark' in replies && replies.dark && 'air' in replies.dark ? { dark: { air: 'Pip' } } : {});
    expect(() => importSave(raw)).toThrow();
  }
});

test('an unknown letter in either snapshot cannot crash the next camp', () => {
  const save = fresh(), good = newTale(save.party[0]!);
  for (const letter of [null, { id: 'constructor', to: 'Midnight' }, { id: 'dean', to: ' ' },
    { id: 'relieved', to: 'Molly', enclosure: ' ' }, { id: 'relieved', to: 'Molly', enclosure: ['Robin'] },
    { id: 'dean', to: 'Molly', enclosure: 'Robin' }]) {
    const bad = { ...good, letter };
    for (const [tale, start] of [[good, bad], [bad, good]]) {
      const raw = JSON.stringify({ ...save, chapter: 'siding', tale, trail: { ...save.trail, tale: start } });
      expect(parse(raw).tale).toBeNull();
      expect(() => importSave(raw)).toThrow();
    }
  }
});

test('the delivery identifies the passenger, the original addressee and only newly filed replies', () => {
  const book = fresh(), tale = newTale(book.party[0]!);
  tale.you.name = 'Fran';
  tale.ending = 'open';
  expect(markEnding(book, tale)).toMatchObject({ first: true, passenger: 'Fran', to: 'Fran' });
  tale.letter = { id: 'open', to: 'Fran' };
  tale.ending = 'dark';
  tale.you.name = 'Tam';
  tale.flags.push('radio-air');
  expect(markEnding(book, tale)).toMatchObject({ id: 'dark', first: true, reply: { id: 'open', channel: 'air' } });
  tale.you.name = 'Jo';
  expect(markEnding(book, tale)).toEqual({ id: 'dark', first: false, to: 'Tam', passenger: 'Jo', reply: undefined });
  expect(book.replies.open?.air).toBe('Tam');
  delete book.post.dark;
  expect(markEnding(book, tale)?.to).toBe('the passenger');
  expect(book.post.dark).toBeUndefined();
});

test('Mouse can add her delay slip to an old letter without changing the original addressee', () => {
  const book = fresh(), tale = newTale({ ...book.party[0]!, name: 'Molly' });
  tale.ending = 'relieved';
  expect(markEnding(book, tale)?.enclosure).toBeUndefined();
  expect(book.enclosures?.relieved).toBeUndefined();
  tale.you.name = 'Robin';
  tale.flags.push('eleven-off');
  expect(markEnding(book, tale)).toMatchObject({ first: false, to: 'Molly', passenger: 'Robin', enclosure: 'Delay slip from Mouse' });
  tale.you.name = 'Tern';
  expect(markEnding(book, tale)?.enclosure).toBeUndefined();
  const carried = newTale(book.party[0]!, { id: 'relieved', to: 'Molly', enclosure: 'Robin' });
  const saved = importSave(JSON.stringify({ ...book, chapter: 'farragut', tale: carried, trail: { ...book.trail, tale: carried } }));
  expect(saved.tale?.letter).toEqual(carried.letter);
  expect(saved.trail.tale?.letter).toEqual(carried.letter);
  expect(saved.post.relieved).toBe('Molly');
  expect(saved.enclosures).toEqual({ relieved: 'Robin' });
});

test('old saves and unearned or damaged enclosures cannot invent a second passenger', () => {
  const old = { ...fresh(), endings: ['relieved', 'open'], enclosures: undefined };
  const previous = { ...fresh(), enclosures: { relieved: 'Robin' } };
  Object.assign(previous, importSave(JSON.stringify(old)));
  expect(previous.enclosures).toEqual({});
  for (const enclosures of [null, [], { relieved: '' }, { open: 5 }, { nowhere: 'Robin' }, { relieved: 'Robin', dark: 'Al' }]) {
    const raw = JSON.stringify({ ...old, enclosures });
    expect(() => importSave(raw)).toThrow();
    expect(parse(raw).enclosures?.relieved).toBe(enclosures && 'relieved' in enclosures && enclosures.relieved ? 'Robin' : undefined);
  }
});

test('the first known passenger who took a lover’s seat can sign an old or new exchange letter', () => {
  for (const from of ['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const) {
    const book = fresh(), tale = newTale({ ...book.party[0]!, name: 'Robin' });
    tale.ending = 'exchange';
    if (from === 'brannoch') {
      book.endings.push('exchange');
      book.post.exchange = 'Molly';
    }
    tale.flags.push('exchanged-' + from);
    expect(markEnding(book, tale)?.enclosure).toBe('A note under the seat');
    expect(book.farewell).toEqual({ from, to: 'Robin' });
    tale.you.name = 'Tern';
    tale.flags = ['exchanged-pip'];
    expect(markEnding(book, tale)?.enclosure).toBeUndefined();
    const carried = newTale(book.party[0]!, { id: 'exchange', to: book.post.exchange!, farewell: book.farewell! });
    const saved = importSave(JSON.stringify({ ...book, chapter: 'local', tale: carried, trail: { ...book.trail, tale: carried } }));
    expect(saved.farewell).toEqual({ from, to: 'Robin' });
    expect(saved.tale?.letter).toEqual(carried.letter);
    expect(saved.trail.tale?.letter?.farewell).toEqual(saved.farewell);
    expect(saved.post.exchange).toBe(from === 'brannoch' ? 'Molly' : 'Robin');
  }
});

test('an unsigned seat stays unsigned and a broken signature cannot be carried into another story', () => {
  const book = fresh(), tale = newTale(book.party[0]!);
  tale.ending = 'exchange';
  markEnding(book, tale);
  const old = JSON.stringify({ ...book, farewell: undefined });
  expect(importSave(old).farewell).toBeNull();
  for (const farewell of [{ from: 'vane', to: 'Kim' }, { from: 'maren', to: '  ' }, 3]) {
    const raw = JSON.stringify({ ...book, farewell });
    expect(() => importSave(raw)).toThrow();
    expect(parse(raw).farewell).toBeNull();
  }
  const farewell = { from: 'pip', to: 'Robin' };
  expect(() => importSave(JSON.stringify({ ...fresh(), farewell }))).toThrow();
  const bad = { ...tale, letter: { id: 'open', to: 'Robin', farewell } };
  expect(() => importSave(JSON.stringify({ ...book, tale: bad, trail: { ...book.trail, tale: bad } }))).toThrow();
});
