import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

async function call(first: string, number: string, request: string, quit = 0, second = true) {
  const plan = ['exchange', ...(second ? ['more-exchange'] : []), number, 'call-direct', request];
  return read(81, { fullCampaign: true, through: 'shift-1', quit,
    lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => ids.includes('receiver') ? [first, 'book', 'cord'].find(id => ids.includes(id)) : undefined,
  });
}

test.each(['cord', 'book'])('follow both telephone clues, beginning with the %s, and keep May’s claim check across a reload', async first => {
  const trip = await call(first, '314', 'wait', 0.21);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['flowers-book', 'flowers-cord', 'flowers-claim', 'flowers-witness']));
  expect(trip.tale).toEqual((await call(first, '314', 'wait')).tale);
  expect(trip.lines.join(' ')).toContain('Five jars of soil');
  expect(trip.lines.join(' ')).not.toContain('six jars of soil');
  expect(cityPapers(trip.tale).find(p => p.name === 'May’s claim check')?.text).toContain('umbrella');
});

test.each(['341', '413'])('a wrong number at %s can still put May through to the hearing', async number => {
  const trip = await call('receiver', number, 'live', 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('live-witness');
  expect(trip.tale.flags).not.toContain('party-line');
  expect(trip.tale.flags).not.toContain('flowers-claim');
  expect(trip.lines.join(' ')).toContain(number === '341' ? 'fourth row' : 'Car Four');
});

test('a broadcast leaves a crowded line, still good enough to take a vote', async () => {
  const trip = await call('cord', 'all', 'break', 0, false);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['party-line', 'cut-cars']));
  expect(trip.tale.flags).not.toContain('flowers-claim');
  expect(trip.lines.join(' ')).toContain('My husband');
});

test('Luz can borrow the clock line for the hearing even after ringing the whole car', async () => {
  const trip = await read(81, { fullCampaign: true, through: 'shift-1', quit: 0.18,
    lean: (cs, w) => w.has('market-hearing') ? ['exchange', 'all', 'live'].find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => ids.find(id => id === 'clock'),
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['clock-read', 'party-line', 'live-witness']));
  expect(trip.lines.join(' ')).toContain('borrow the line');
});

for (const route of ['divide', 'brake', 'roof', 'flats']) for (const receipt of [true, false]) {
  test('the sixth jar reaches May via ' + route + (receipt ? ' with the duplicate' : ' without a ticket'), async () => {
    const shifts = [route === 'roof' ? 'roofs' : 'laundry', 'exchange'];
    const options = ['green', 'drawer-card', 'read-peaches', ...shifts, 'refund', 'splice', ...(receipt ? ['more-exchange'] : []),
      '314', 'wait', route, 'pairs', 'one-each', 'letters'];
    const journey = (quit: number) => read(83, { fullCampaign: true, through: 'home-service', quit,
      lean: (cs, w) => w.has('ada-ticket') ? options.find(id => cs.some(c => c.id === id)) : undefined,
      visit: ids => ['cord', 'book', 'tomato', 'last-nine', 'soup-news'].find(id => ids.includes(id)) });
    const trip = await journey(0.16);
    expect(trip.problems).toEqual([]);
    const flags = trip.tale.flags;
    expect(flags).toContain('city-' + route);
    expect(flags.includes('flowers-claim')).toBe(receipt);
    expect(flags).toContain('flowers-home');
    expect(flags).toContain('barbara-here');
    expect(flags.includes('flowers-sent')).toBe(receipt && (route === 'brake' || route === 'divide'));
    const story = trip.lines.join(' ');
    expect(story.includes('in the hem of my coat')).toBe(!receipt && (route === 'brake' || route === 'divide'));
    expect(story).not.toContain('giving her the directions. She’s coming.');
    expect(story).toContain('Roy');
    expect(cityPapers(trip.tale).find(p => p.name === 'May’s red case')?.text).toContain('Roy');
    expect(trip.tale).toEqual((await journey(0)).tale);
  });
}
