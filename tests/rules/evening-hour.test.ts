import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { SERVICES, service, type Service } from '../../src/story/services';
import { read } from './reader';

async function market(plan: string, link: Service, quit = 0) {
  const jobs = plan === 'roof' ? ['roofs', 'exchange'] : ['laundry', 'exchange'];
  const visits = ['street-news', 'soup-news', 'luz-news', 'blue-wire', 'talk-em'];
  return read(52, { fullCampaign: true, through: 'evening-hour', quit,
    visit: ids => visits.find(id => ids.includes(id)),
    lean: (cs, w) => {
      const pick = w.has('em-out') ? ['find-boot', 'deliver-bag', 'joe-ask', 'esther-no', link]
        : w.has('city-' + plan) ? ['list', 'labels', link === 'post' ? 'later' : 'listen']
        : w.has('market-hearing') ? [...jobs, 'vote', plan] : [];
      return pick.find(id => cs.some(c => c.id === id));
    } });
}

test.each(['flats', 'roof', 'divide', 'brake'])('what became of the street after the vote · %s', async plan => {
  for (const link of Object.keys(SERVICES) as Service[]) {
    const trip = await market(plan, link);
    const again = await market(plan, link, 0.13);
    expect(trip.problems).toEqual([]);
    expect(again.problems).toEqual([]);
    expect(again.tale).toEqual(trip.tale);
    const t = trip.tale;
    expect(service(t.flags)).toBe(link);
    expect(t.flags).toEqual(expect.arrayContaining(['city-' + plan, 'street-news', 'joe-offer', 'luz-news', 'find-boot', 'esther-answered', 'two-invites']));
    expect(t.flags.includes('statement-played')).toBe(link !== 'post');
    expect(t.flags.includes('statement-live')).toBe(link === 'post');
    expect(t.flags.includes('esther-no')).toBe(link === 'post');
    expect(t.flags.includes('deliver-bag')).toBe(plan === 'divide');
    expect(t.flags).not.toContain('bag-waiting');
    expect(cityPapers(t)).toContainEqual({ icon: 'route', name: SERVICES[link].name, text: SERVICES[link].note });
  }
});
