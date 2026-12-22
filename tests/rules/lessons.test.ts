import { expect, test } from 'vitest';
import { LESSONS, lessonFor } from '../../src/game/lessons';
import { arena, foe, hero } from './harness';

const all = Object.keys(LESSONS), only = (id: string) => all.filter((x) => x !== id);
const maren = () => hero('maren');

test('the first lesson is how to move, and each is taught once', () => {
  const c = maren(), e = arena([[c, 5, 5], [foe('giant-rat'), 15, 15]]);
  expect(lessonFor(e, c, [])).toBe('move');
  expect(lessonFor(e, c, ['move'])).not.toBe('move');
  expect(lessonFor(e, c, all)).toBeNull();
});
test('striking comes up when a foe is in reach, and not before', () => {
  const c = maren(), rat = foe('giant-rat'), e = arena([[c, 5, 5], [rat, 15, 15]]);
  expect(lessonFor(e, c, only('strike'))).toBeNull();
  rat.pos = { x: 6, y: 5 };
  expect(lessonFor(e, c, only('strike'))).toBe('strike');
});
test('the attack penalty comes up after the first swing, while there’s still something to do about it', () => {
  const c = maren(), e = arena([[c, 5, 5], [foe('giant-rat'), 6, 5]]);
  expect(lessonFor(e, c, only('again'))).toBeNull();
  c.turn.attacks = 1; c.turn.actions = 2;
  expect(lessonFor(e, c, only('again'))).toBe('again');
  c.turn.actions = 0;
  expect(lessonFor(e, c, only('again'))).toBeNull();
});
test('flanking comes up when a friend is on one side and nobody is on the other', () => {
  const c = maren(), pip = hero('pip'), rat = foe('giant-rat'), e = arena([[c, 5, 5], [pip, 8, 7], [rat, 7, 7]]);
  expect(lessonFor(e, c, only('flank'))).toBe('flank');
  c.pos = { x: 6, y: 7 };
  expect(lessonFor(e, c, only('flank'))).toBeNull();
});
test('a foe with Reactive Strike is worth a warning, and a rat isn’t', () => {
  for (const [id, want] of [['orc-veteran', 'reactive'], ['giant-rat', null]] as const) { const c = maren(), e = arena([[c, 5, 5], [foe(id), 6, 5]]); expect(lessonFor(e, c, only('reactive'))).toBe(want); }
});
test('the shield comes up with one action left, unless it’s already up', () => {
  const c = maren(), e = arena([[c, 5, 5], [foe('giant-rat'), 15, 15]]);
  c.shield = { id: 'steel', name: 'Steel Shield', ac: 2, hardness: 5, hp: 20, maxHp: 20, raised: false };
  c.turn.actions = 1;
  expect(lessonFor(e, c, only('shield'))).toBe('shield');
  c.shield.raised = true;
  expect(lessonFor(e, c, only('shield'))).toBeNull();
});
test('a fallen friend outranks everything but the basics', () => {
  const c = maren(), pip = hero('pip'), e = arena([[c, 5, 5], [pip, 6, 6], [foe('giant-rat'), 6, 5]]);
  pip.hp = 0; pip.dying = 1;
  expect(lessonFor(e, c, ['move'])).toBe('dying');
});
