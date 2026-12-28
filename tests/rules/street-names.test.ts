import { expect, test } from 'vitest';
import { cruel, read } from './reader';
import { storyItems } from '../../src/story/pack';
import { buildOf, newTale } from '../../src/story/world';

test.each([[2, 'first arrow'], [5, 'an uncle']] as const)('the names you read on M Street get the last word on the train, seed %i', async (seed, memory) => {
  const r = await read(seed, {
    quit: 0.2,
    lean: (choices, w) => {
      const has = (id: string) => choices.some(c => c.id === id);
      if (has('bridge') && has('skip')) return memory === 'an uncle' ? 'bridge' : 'skip';
      if (has('out') && has('watch')) return 'out';
      if (w.has('street-blood') && has('no') && has('yes')) return 'yes';
      return cruel(choices, w);
    },
  });
  expect(r.problems).toEqual([]);
  expect(r.tale.flags).toEqual(expect.arrayContaining(['aldis-dead', 'carol-read', 'miriam-read', 'street-names']));
  const page = storyItems(r.tale).find(item => item.name === 'M Street register');
  expect(page?.text).toContain(memory);
  expect(page?.text).toContain('I said yes');
  expect(page?.text).toContain('until six');
  expect(r.lines.filter(s => s.includes('leaves out the margins'))).toHaveLength(1);
  expect(r.lines.findIndex(s => s.includes('leaves out the margins'))).toBeGreaterThan(r.lines.findIndex(s => s.includes('rain on coats')));
});

test('the original register carries the names you read, never the names you spared', () => {
  const people = [['aldis-dead', 'Aldis Marsh'], ['carol-read', 'Carol Whitlock'], ['miriam-read', 'Miriam']] as const;
  for (let mask = 0; mask < 8; mask++) {
    const t = newTale({ ...buildOf('pip'), id: 'you' });
    t.flags.push('street-names', 'street-blood');
    for (const [i, [flag]] of people.entries()) if (mask & (1 << i)) t.flags.push(flag);
    const register = () => storyItems(t).find(item => item.name === 'M Street register');
    expect(!!register()).toBe(mask !== 0);
    expect(register()?.text ?? '').not.toContain('until six');
    for (const [i, [, name]] of people.entries()) expect(!!register()?.text.includes(name)).toBe(!!(mask & (1 << i)));
    t.flags.push('street-margins');
    expect(!!register()?.text.includes('until six')).toBe(!!(mask & 4));
  }
});
