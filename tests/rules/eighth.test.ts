import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

for (const [saved, detail, recognition] of [
  ['door', 'blue door', 'scratch under the knob'],
  ['strip', 'height marks', 'same height'],
  ['plank', 'green boards', 'squeak'],
] as const) {
  test('the Bells bring the ' + detail + ' from home and Birdie finds it at Number Six', async () => {
    const trip = await read(52, {
      fullCampaign: true, through: 'first-station', quit: 0.14,
      visit: ids => ['heights', 'soap', 'pipes'].find(id => ids.includes(id)),
      lean: (cs, w) => w.has('market-hearing') ? ['laundry', 'exchange', 'more-suds', 'match-sock', 'stripes', 'vote', 'flats', saved].find(id => cs.some(c => c.id === id)) : undefined,
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['matched-pair', 'salvage-' + saved, 'moved-street', 'bells-home']));
    const notice = cityPapers(trip.tale).find(p => p.name === 'Number Six on Eighth');
    expect(notice?.text).toContain(detail);
    expect(trip.lines.some(line => line.includes('two little socks'))).toBe(true);
    expect(trip.lines.some(line => line.includes(recognition))).toBe(true);
    expect(trip.lines.some(line => line.includes('our bus'))).toBe(true);
  });
}
