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
