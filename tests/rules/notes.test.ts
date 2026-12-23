import { expect, test } from 'vitest';
import { type Note, asFile, asText, readNotes } from '../../src/game/notes';

const note = (at: number, more: Partial<Note> = {}): Note => ({ at, text: 'This bit drags', where: 'Doors Opening, Under Thornwood', doing: 'The Conductor: Ah. Passengers.', picks: ['What is on that sheet?'], party: ['Maren Holt', 'Pip Underlark'], build: 'x1', screen: '475 by 660', moment: { chapter: 'crypt', trail: null, fight: null }, ...more });

test('notes read back exactly as they were stored', () => {
  const all = [note(1), note(2, { text: 'Two\nlines, “quoted”' })];
  expect(readNotes(JSON.stringify(all))).toEqual(all);
});
test('damaged storage loses only what makes no sense', () => {
  for (const junk of [null, '', '{', '7', '{}', 'null']) expect(readNotes(junk)).toEqual([]);
  const [kept, ...rest] = readNotes(JSON.stringify([null, 4, { text: 'no date' }, { at: 1, text: '' }, { at: 5, text: 'bare', picks: 'x', party: [1, 'Pip'] }]));
  expect(rest).toEqual([]);
  expect(kept).toMatchObject({ at: 5, text: 'bare', where: '', picks: [], party: ['Pip'] });
});
test('as text, a note says what was written, where, and what was going on', () => {
  const text = asText([note(1), note(2, { text: 'Second', doing: '', picks: [], party: [] })]);
  for (const part of ['This bit drags', 'Doors Opening, Under Thornwood', 'At the time: The Conductor: Ah. Passengers.', 'Latest choices: What is on that sheet?', 'With: Maren Holt, Pip Underlark']) expect(text).toContain(part);
  expect(text.slice(text.indexOf('Second'))).toBe('Second');
  expect(text.indexOf('This bit drags')).toBeLessThan(text.indexOf('Second'));
});
test('the file carries every moment on its last line', () => {
  const all = [note(1), note(2)];
  expect(readNotes(asFile(all).trimEnd().split('\n').at(-1)!)).toEqual(all);
});
