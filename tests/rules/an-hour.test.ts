import { expect, test } from 'vitest';
import { MATES } from '../../src/story/companions';
import { fileCard, newsFromEm } from '../../src/story/return-post';
import { flirty, read } from './reader';

for (const [seed, mate, first, second] of [
  [8, 'maren', 'press', 'sow'], [2, 'brannoch', 'cold', 'refill'], [13, 'grukka', 'count', 'sneeze'],
  [6, 'pip', 'keep', 'wind'], [3, 'fizzwick', 'rest', 'play'], [1, 'ilyrene', 'kiss', 'weather'],
] as const) {
  test(mate + ' keeps the appointment only if invited', async () => {
    const journey = (key: string, quit: number) => read(seed, { fullCampaign: true, quit,
      visit: ids => [...MATES, 'embers', 'guest-list'].find(id => ids.includes(id)),
      lean: (cs, w) => cs.find(c => c.id === (key ? 'early-' : 'here-') + mate || c.id === 'hour-' + key)?.id ?? flirty(cs, w),
    });
    for (const key of [first, second, '']) {
      const a = await journey(key, 0), b = await journey(key, 0.14);
      expect(a.problems).toEqual([]);
      expect(b.problems).toEqual([]);
      expect(a.tale).toEqual(b.tale);
      expect(a.tale.flags).toContain((key ? 'early-' : 'here-') + mate);
      expect(a.tale.flags.filter(f => f === 'hour-' + first || f === 'hour-' + second)).toEqual(key ? ['hour-' + key] : []);
      expect(a.lines.join(' ').includes('hour in the glass')).toBe(!!key);
      const card = fileCard({ returns: [] }, b.tale)!;
      expect(card.hour).toBe(key || undefined);
      expect(newsFromEm(card).enclosure?.from.toLowerCase()).toBe(key ? mate : undefined);
    }
  });
}

test('the party who forgot you makes a new memory from Ada’s sign', async () => {
  const a = await read(1, { fullCampaign: true, luck: 0.7, quit: 0.15,
    visit: ids => [...MATES, 'embers', 'guest-list'].find(id => ids.includes(id)),
    lean: (cs, w) => ['investigate', 'return', 'two-rings', 'yard', 'show-receipt', 'forward', 'post', 'early-ilyrene', 'hour-weather']
      .find(id => cs.some(c => c.id === id)) ?? flirty(cs, w),
  });
  expect(a.problems).toEqual([]);
  expect(a.tale.ending).toBe('forward');
  expect(a.tale.flags).toContain('hour-weather');
  expect(a.lines.find(l => l.includes('hour in the glass'))).toContain('Ilyrene holds up a sign');
  expect(a.tale.deeds.at(-1)).toContain('rain falling up');
});
