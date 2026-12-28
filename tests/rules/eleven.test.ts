import { expect, test } from 'vitest';
import { willing } from '../../src/story/doors';
import { read } from './reader';

test('only the short-handed rescue brings the sisters back to the operator’s window', async () => {
  const sizes = new Set<number>();
  for (let seed = 1; seed <= 120 && sizes.size < 3; seed++) {
    const helpers: string[] = [];
    const trip = (attempt: boolean, quit: number) => read(seed, { quit, lean: (choices, w) => {
      if (choices.some(c => c.id === 'try') && choices.some(c => c.id === 'drive')) {
        if (!helpers.length) helpers.push(...willing(w).map(h => h.name));
        return attempt ? 'try' : 'drive';
      }
    } });
    const saved = await trip(true, 0.2);
    if (!helpers.length || sizes.has(helpers.length)) continue;
    sizes.add(helpers.length);
    expect(saved.problems).toEqual([]);
    expect(saved.tale).toEqual((await trip(true, 0)).tale);
    expect(saved.tale.flags).toContain('eleven-off');
    expect(saved.tale.ending).toBe('relieved');
    const rescue = saved.tale.deeds.filter(deed => deed.includes('got eleven children off'));
    expect(rescue).toHaveLength(1);
    for (const name of helpers) expect(rescue[0]!.toLowerCase()).toContain(name.toLowerCase());
    expect(saved.lines.filter(line => line.includes('a yellow mitten taps'))).toHaveLength(1);
    const skipped = await trip(false, 0.2);
    expect(skipped.problems).toEqual([]);
    expect(skipped.tale.ending).toBe('relieved');
    expect(skipped.tale.flags).not.toContain('eleven-off');
    expect(skipped.lines.some(line => line.includes('yellow mitten'))).toBe(false);
  }
  expect(sizes).toEqual(new Set([1, 2, 3]));
});
