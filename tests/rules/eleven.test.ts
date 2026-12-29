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

test('only the signed slip can buy two minutes at Farragut, and keeping it still allows the hold', async () => {
  const trip = (enclosure: string | undefined, use: boolean, quit = 0.2) => read(1, {
    letter: { id: 'relieved', to: 'Molly', enclosure }, quit,
    lean: choices => choices.some(c => c.id === 'show-slip') ? (use ? 'show-slip' : 'defend') : 'announce',
  });
  const waited = await trip('Robin', true);
  expect(waited.problems).toEqual([]);
  expect(waited.tale.flags).toContain('delay-used');
  expect(waited.lines).toContain('Then I’ve got five minutes to learn their names.');
  expect(waited.lines.find(line => line.includes('This is Georgetown'))).toContain('channel Robin used');
  expect(waited.lines).not.toContain('Ray, there isn’t a train.');
  expect(waited.tale.deeds.filter(line => line.includes('Robin') && line.includes('two minutes'))).toHaveLength(1);
  expect(waited.fights.filter(f => f.chapter === 'farragut')).toHaveLength(0);
  expect(waited.tale).toEqual((await trip('Robin', true, 0)).tale);
  for (const standard of [await trip('Robin', false), await trip(undefined, true)]) {
    expect(standard.problems).toEqual([]);
    expect(standard.tale.flags).not.toContain('delay-used');
    expect(standard.lines.find(line => line.includes('This is Georgetown'))).not.toContain('Robin');
    expect(standard.fights.find(f => f.chapter === 'farragut')?.goal).toMatchObject({ kind: 'hold', rounds: 6 });
  }
});
