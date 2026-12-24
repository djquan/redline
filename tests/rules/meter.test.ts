import { expect, test } from 'vitest';
import { FINDS } from '../../src/rules/boons';
import { change, meter, pay, reply } from '../../src/rules/meter';
import { World } from '../../src/story/world';
import { read } from './reader';

test('the cab has to take an exact fare and cannot use a coin twice', () => {
  const start = meter(0);
  expect(change(start)).toEqual([1, 2, 3, 4, 5]);
  expect(reply(pay(start, 1))).toBe(5);
  expect(change(pay(pay(start, 1), 5))).toEqual([]);
  expect(() => pay(pay(start, 1), 1)).toThrow();
  expect(() => pay(pay(start, 5), 4)).toThrow();
  expect(start.paid).toEqual([]);
});

test.each([0, 1, 2] as const)('puzzle %i has one winning opening against every possible reply', night => {
  type Hand = ReturnType<typeof meter>;
  const wins = (h: Hand): number[] => change(h).filter(i => !wins(pay(h, i)).length);
  let start = meter(night);
  expect(wins(start)).toEqual([[3], [4], [5]][night]);
  for (const coin of change(start)) {
    const next = pay(start, coin), options = wins(next);
    if (options.length) expect(options).toContain(reply(next));
  }
  for (let i = 0; change(start).length; i++) {
    const before = change(start);
    start = pay(start, reply(start));
    expect(change(start).length).toBeLessThan(before.length);
  }
  expect(start.paid.length % 2).toBe(1);
});

test('three fares pay out once apiece and release the driver even across a restart', async () => {
  const game = await read(74, {
    quit: 0.4, visit: ids => ids.find(id => id === 'taxi'),
    lean: cs => cs.find(c => c.id === 'meter' || c.id === 'tip-please')?.id ?? cs.find(c => c.coin && c.why)?.id ??
      cs.find(c => c.id === 'no')?.id,
  });
  expect(game.problems).toEqual([]);
  expect(game.tale.flags.filter(f => f.startsWith('fare-'))).toEqual(['fare-0', 'fare-1', 'fare-2']);
  const w = new World(game.tale);
  expect(w.tale.finds[w.you.id]).toContain('reins');
  expect(FINDS).not.toContain('reins');
  expect(game.lines.join(' ')).toMatch(/Miss May/);
});
