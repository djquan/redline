import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

test.each(['bed-dot', 'bed-kit', 'bed-jan'])('the shelter keeps the first attempt at %s and teaches you to count gaps', async answer => {
  const trip = await read(52, { fullCampaign: true, through: 'depot', quit: 0.12,
    visit: ids => ['night-register', 'shift'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('market-hearing') ? [answer, 'bed-kit', 'vote', 'brake', 'measure-taps', 'pa'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['bunks-ready', 'measured-taps', 'empty-cabs', 'walk-pa']));
  expect(trip.lines.filter(line => line.includes('four pillowcases'))).toHaveLength(1);
  expect(trip.tale.flags.includes('first-rota')).toBe(answer === 'bed-kit');
  expect(cityPapers(trip.tale).find(p => p.name === 'Linnet’s ruler')?.text).toContain('twenty-four');
  expect(trip.lines.some(l => l.includes('Ilyrene was right. The cab'))).toBe(false);
});

for (const mark of ['height-ribbon', 'height-door']) {
  test(mark + ' travels from Linnet to Birdie across a reload', async () => {
    const trip = await read(52, { fullCampaign: true, through: 'first-station', quit: 0.14,
      visit: ids => ['night-register', 'shift'].find(id => ids.includes(id)),
      lean: cs => ['bed-kit', mark].find(id => cs.some(c => c.id === id)) });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['bunks-ready', mark, 'bells-home']));
    expect(trip.lines.filter(s => s.includes('four foot three'))).toHaveLength(1);
    expect(cityPapers(trip.tale).find(p => p.name === 'Linnet’s ruler')?.text).toContain(mark === 'height-ribbon' ? 'ribbon' : 'door');
  });
}
