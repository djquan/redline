import { readNote } from '../../src/game/table';
import { expect, test } from 'vitest';
import { fresh, parse } from '../../src/game/saved';
import { PREMADES } from '../../src/rules/premades';
import { ENDINGS } from '../../src/story/finale';
import { kettleBook } from '../../src/story/kettle-book';
import type { End } from '../../src/story/letters';
import { storyItems, validPack } from '../../src/story/pack';
import { MATES, World, newTale } from '../../src/story/world';
import { read } from './reader';

test.each(Object.keys(ENDINGS) as End[])('the ledger preserves the night of %s across save, loss and reunion', end => {
  const w = new World(newTale(PREMADES[0]!));
  w.end(end);
  for (const m of MATES) w.join(m);
  for (const f of ['sent-knight', 'marcus', 'biscuit-print', 'bridge-told']) w.flag(f);
  const { book } = kettleBook(w, end);
  w.tale.ledger = book;
  w.part('maren', 'dead');
  w.bury('denise');
  expect(book.company.join(' ')).toContain('thirty-one names');
  expect(book.towns[0]).toMatch(/^Denise/);
  expect(kettleBook(w, end).book.towns[0]).toContain('foil over it');
  expect(book.post.join(' ').includes('her father does the same')).toBe(end === 'forward');
  expect(book.post.join(' ')).toContain('BISCUIT, LOCAL ARTIST');
  expect(kettleBook(w, end).book.company).not.toEqual(book.company);
  const save = fresh();
  save.tale = w.tale;
  save.trail.tale = w.tale;
  save.chapter = 'other-side';
  const restored = parse(JSON.stringify(save), true);
  expect(restored.tale?.ledger).toEqual(book);
  expect(readNote(JSON.stringify({ t: 'tale', chapter: save.chapter, trail: save.trail }))).toMatchObject({ trail: { tale: { ledger: book } } });
  expect(storyItems(restored.tale!).filter(i => i.ledger)).toHaveLength(1);
});

test('an old pack works without the ledger and a malformed or unbounded book is rejected', () => {
  const tale = newTale(PREMADES[0]!);
  expect(validPack(tale)).toBe(true);
  for (const ledger of [null, {}, { company: [], towns: [1], post: [] }, { company: [], towns: ['a'.repeat(600)], post: [] }]) {
    const trail = { entries: [], luck: [], tale: { ...tale, ledger } };
    expect(readNote(JSON.stringify({ t: 'tale', chapter: 'other-side', trail }))).toBeNull();
    expect(parse(JSON.stringify({ ...fresh(), chapter: 'other-side', tale, trail })).tale).toBeNull();
  }
});

test('hearing a shorter version changes neither the ledger nor the outcome, even after resuming', async () => {
  const full = await read(1, { lean: () => 'ledger-all' });
  for (const section of ['later', 'company', 'post', 'towns']) {
    const short = await read(1, { lean: () => 'ledger-' + section, quit: 0.18 });
    expect(short.problems).toEqual([]);
    expect(short.tale).toEqual(full.tale);
    expect(short.lines.length).toBeLessThan(full.lines.length);
  }
});
