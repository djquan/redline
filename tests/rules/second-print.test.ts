import { expect, test } from 'vitest';
import { storyItems } from '../../src/story/pack';
import { type Mate, firstName } from '../../src/story/world';
import { read } from './reader';

const passenger = { maren: 3, brannoch: 2, grukka: 2, pip: 1, fizzwick: 1, ilyrene: 1 };

function paid(who: Mate, reply: 'truth' | 'ahead' | 'quiet', photo = true) {
  return read(passenger[who], {
    quit: 0.2, bring: who,
    visit: ids => ids.includes('june') ? photo ? 'june' : 'denise' : undefined,
    lean: (cs, w) => cs.find(c =>
      c.id === 'one' && cs.some(v => v.id === 'half') ||
      c.id === who && cs.some(v => v.id === 'none') ||
      c.id === 'give' && w.has('two-knots') ||
      c.id === 'june-' + reply)?.id,
  });
}

test.each(['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const)('June sends her print to %s and a message comes back', async who => {
  const { tale, problems, lines } = await paid(who, 'truth');
  expect(problems).toEqual([]);
  expect(tale.flags).toEqual(expect.arrayContaining(['photo-' + who, 'paid-' + who, 'june-truth', 'photo-delivered']));
  expect(tale.slain).toContain(who);
  const photo = storyItems(tale).find(x => x.icon === 'photo');
  expect(photo?.text).toContain(firstName(who));
  expect(photo?.text).toContain('wrote');
  expect(lines.filter(l => l.includes('other print'))).toHaveLength(1);
  expect(lines.findIndex(l => l.includes('other print'))).toBeGreaterThan(lines.findIndex(l => l.includes('rain on coats')));
});

test('keeping up the story or declining the conversation changes what rides the train', async () => {
  const ahead = await paid('pip', 'ahead'), quiet = await paid('pip', 'quiet');
  expect([...ahead.problems, ...quiet.problems]).toEqual([]);
  expect(ahead.tale.flags).toEqual(expect.arrayContaining(['june-ahead', 'photo-delivered']));
  expect(ahead.lines.some(l => l.includes('went on ahead') && l.includes('exactly'))).toBe(true);
  expect(quiet.tale.flags).toContain('june-quiet');
  expect(quiet.tale.flags).not.toContain('photo-delivered');
  expect(quiet.lines.some(l => l.includes('other print'))).toBe(false);
  expect(quiet.lines.some(l => l.includes('picked your pocket again'))).toBe(true);
});

test('June can witness the toll without having taken a picture', async () => {
  const { tale, lines, problems } = await paid('pip', 'truth', false);
  expect(problems).toEqual([]);
  expect(tale.flags).toContain('paid-pip');
  expect(tale.flags).toContain('june-truth');
  expect(tale.flags).not.toContain('photo-delivered');
  expect(lines.some(l => l.includes('other print'))).toBe(false);
  expect(storyItems(tale).some(x => x.icon === 'photo')).toBe(false);
});
