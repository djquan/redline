import { expect, test } from 'vitest';
import { motions } from '../../src/story/hearing';
import { World } from '../../src/story/world';
import { read } from './reader';

test('each pair of shifts opens its own two proposals plus the emergency brake', async () => {
  for (const omit of ['laundry', 'roofs', 'exchange']) {
    const jobs = ['laundry', 'roofs', 'exchange'].filter(id => id !== omit);
    const offers = ['flats', 'roof', 'divide', 'brake'].filter(id => id !== ({ laundry: 'flats', roofs: 'roof', exchange: 'divide' }[omit]));
    for (const move of offers) {
      const trip = await read(52, { fullCampaign: true, through: 'hearing', quit: 0.11,
        lean: (cs, w) => w.has('market-hearing') ? [...jobs, 'crew', 'loss', 'hitch', 'voice', 'vote', move].find(id => cs.some(c => c.id === id)) : undefined });
      expect(trip.problems).toEqual([]);
      expect(motions(new World(trip.tale)).map(c => c.id)).toEqual(offers);
      expect(trip.tale.flags.filter(f => f.startsWith('city-'))).toEqual(['city-' + move]);
      expect(trip.tale.flags).toEqual(expect.arrayContaining(['knows-lift', 'green-floor', 'roof-cost']));
      expect(trip.tale.flags.includes('may-asked')).toBe(omit !== 'exchange');
      const vote = trip.lines.find(line => line.includes('motion carries'));
      expect(vote).toContain(omit === 'laundry' ? 'bus tickets' : 'Thirty keys');
      if (omit === 'laundry') expect(vote).not.toContain('keys');
    }
  }
});

test('a promise to the street survives an interrupted hearing and matters to Sylvie', async () => {
  for (const proposal of ['flats', 'roof']) {
    const trip = await read(95, { fullCampaign: true, through: 'hearing', quit: 0.16,
      lean: (cs, w) => w.has('ada-home') ? ['houses', 'laundry', 'roofs', 'vote', proposal].find(id => cs.some(c => c.id === id)) : undefined });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toContain('pledge-houses');
    expect(trip.tale.flags.includes('pledge-kept')).toBe(proposal === 'roof');
    expect(trip.lines.some(s => s.includes('I thought you meant something else'))).toBe(proposal === 'flats');
  }
});
