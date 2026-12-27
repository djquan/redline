import { kind, read } from './reader';
import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { World, newTale } from '../../src/story/world';
import { requestSource, requestedStop } from '../../src/story/request-stop';
import { storyItems } from '../../src/story/pack';

const start = () => new World(newTale({ ...PREMADES[0]!, id: 'you' }));

test('a request needs one unserved destination and the actual punch or the owner’s reply', () => {
  const w = start(), t = w.tale;
  expect(requestSource(t, 4, 2)).toBeUndefined();
  t.pack = [{ id: 'punch', source: 'Battle', stamp: 'dawn' }];
  expect(requestSource(t, 2, 2)).toBeUndefined();
  expect(requestSource(t, 3, 2)).toBe('punch');
  t.equipped = { punch: 'you' };
  expect(requestSource(t, 2, 1)).toBe('punch');
  t.pack = [];
  delete t.equipped.punch;
  w.flag('returned-punch');
  expect(requestSource(t, 2, 1)).toBe('receipt');
  expect(requestSource(t, 1, 1)).toBeUndefined();
});

test('one punched ticket records the exact stop in the pack and cannot be used twice', () => {
  const w = start(), t = w.tale;
  w.flag('returned-punch');
  w.flag('request-hall');
  expect(requestedStop(t)).toBe('Coronation');
  expect(storyItems(t).filter(i => i.icon === 'moon')).toEqual([
    expect.objectContaining({ text: expect.stringContaining('Coronation') }),
  ]);
  expect(requestSource(t, 4, 2)).toBeUndefined();
});

test('a real punched fare survives an interrupted local journey', async () => {
  for (const quit of [0, 0.12]) {
    const run = await read(7, {
      luck: 1, lootSeed: 0, quit,
      lean: (cs, w) => cs.find(c => c.id === 'request')?.id ?? cs.find(c => c.id === 'bridge')?.id ?? kind(cs, w),
    });
    expect(run.problems).toEqual([]);
    expect(requestedStop(run.tale)).toBe('Tollgate Bridge');
    expect(run.tale.flags.filter(f => f.startsWith('request-'))).toHaveLength(1);
    expect(run.lines.filter(l => l.includes('paper crescents'))).toHaveLength(1);
    expect(run.lines.filter(l => l.includes('Maren waves back'))).toHaveLength(1);
  }
});
