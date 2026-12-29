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

test.each(['swap-boot', 'find-boot', 'new-boots'])('Em remembers who changed first · %s', async choice => {
  const trip = await read(52, { fullCampaign: true, through: 'home-service', quit: 0.18,
    lean: (cs, w) => w.has('em-out') ? [choice, 'quilt', 'stay-minute'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining([choice, 'loft-quilt', 'stay-minute']));
  expect(trip.lines.some(line => line.includes('leave a lamp on'))).toBe(true);
  expect(trip.lines.some(line => line.includes('your right') && line.includes('their left'))).toBe(true);
  expect(trip.lines.some(line => line.includes('You change hands'))).toBe(choice !== 'swap-boot');
  expect(trip.lines.some(line => line.includes('gave up your right boot'))).toBe(choice === 'swap-boot');
  expect(trip.lines.some(line => line.includes('two left boots'))).toBe(true);
});

test.each(['calls', 'post', 'radio'] as const)('Harry finds his father through the %s connection', async link => {
  const trip = await market('divide', link, 0.22);
  expect(trip.problems).toEqual([]);
  expect(trip.lines.some(line => line.includes('Mr. Brown'))).toBe(true);
  const copy = cityPapers(trip.tale).find(p => p.picture === 'first-catch');
  expect(!!copy).toBe(link === 'post');
  if (copy) expect(copy.text).toContain('Harry');
});

for (const [order, silver, detail] of [
  ['counter-tea', 0, 'blue cup'], ['counter-soup', 36, 'pepper'], ['counter-road', 90, 'second bag'],
] as const) test('The night counter serves its first customer · ' + order, async () => {
  let purse = 0;
  const trip = (quit: number) => read(52, { fullCampaign: true, through: 'home-service', quit,
    visit: ids => ['soup-news', 'blue-wire'].find(id => ids.includes(id)),
    lean: (cs, w) => {
      if (cs.some(c => c.id === 'joe-counter')) purse = w.tale.silver;
      return ['joe-counter', order].find(id => cs.some(c => c.id === id));
    } });
  const a = await trip(0), b = await trip(0.18);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(b.tale).toEqual(a.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['joe-offer', order, 'counter-open']));
  expect(a.tale.silver).toBe(purse - silver);
  expect(a.lines.join(' ')).toContain(detail);
  expect(cityPapers(a.tale).find(x => x.name === 'Joe’s night counter')?.text).toContain(detail);
});
