import { expect, test } from 'vitest';
import { kind, read } from './reader';

test('the white curl inside a random find leads to two artists on the platform after an interrupted journey', async () => {
  const run = await read(7, {
    luck: 1, lootSeed: 4, quit: 0.13,
    lean: (cs, w) => cs.find(c => c.id === 'signed')?.id ?? kind(cs, w),
    visit: ids => ids.find(id => id === 'collar'),
  });
  expect(run.problems).toEqual([]);
  expect(run.tale.flags).toContain('biscuit-signed');
  expect(run.tale.flags).not.toContain('red-collar');
  expect(run.tale.flags).not.toContain('biscuit-print');
  expect(run.lines.filter(line => line.includes('Granddad’s mustache'))).toHaveLength(1);
  expect(run.lines.filter(line => line.includes('business partner has to go for a walk'))).toHaveLength(1);
});
