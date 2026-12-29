import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

test('help at the mill comes from the hearing and the four lines, with one crew per journey', async () => {
  const teams = new Set<string>();
  let short = false;
  for (let seed = 1; seed <= 30; seed++) {
    const trip = await read(seed, { through: 'volunteers', fullCampaign: true, quit: seed % 3 === 0 ? 0.18 : 0,
      visit: ids => ['river-phone', 'coil', 'stall'].find(id => ids.includes(id)),
      lean: (cs, w) => w.has('driver-lesson') ? ['public-roll', 'divers', 'grow-pear', teams.has('crew-operators') ? 'riggers' : 'operators'].find(id => cs.some(c => c.id === id)) : undefined });
    const { tale: t } = trip, has = (id: string) => t.flags.includes(id);
    expect(trip.problems).toEqual([]);
    expect(t.flags).toEqual(expect.arrayContaining(['kavi-rope', 'ripe-pear', 'first-twenty', 'thirty-names']));
    const crews = t.flags.filter(id => ['crew-divers', 'crew-riggers', 'crew-operators'].includes(id));
    expect(crews).toHaveLength(1);
    teams.add(crews[0]!);
    const ready = has('blue-air') || has('suds-pipe') || has('water-fixed');
    if (!ready) short = true;
    expect(has('crew-divers')).toBe(ready);
    expect(has('terms-public-roll')).toBe(has('pledge-kept') || has('soup-witness'));
    expect(has('thirty-pears')).toBe(has('ada-pear') || has('green-library'));
    expect(t.flags.filter(id => id.startsWith('terms-'))).toHaveLength(1);
    expect(cityPapers(t).filter(p => p.name === 'Thirty volunteers')).toHaveLength(1);
    expect(t.silver).toBeGreaterThanOrEqual(0);
  }
  expect(short).toBe(true);
  expect(teams).toEqual(new Set(['crew-operators', 'crew-riggers', 'crew-divers']));
});

test.each(['pairs', 'open-book', 'public-roll'])('the relief crew can insist on %s and keep its agreement', async terms => {
  const trip = await read(81, { through: 'volunteers', fullCampaign: true, quit: 0.15,
    lean: (cs, w) => w.has('ada-ticket') ? ['riders', 'exchange', 'divide', terms].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags.filter(id => id.startsWith('terms-'))).toEqual(['terms-' + terms]);
});
