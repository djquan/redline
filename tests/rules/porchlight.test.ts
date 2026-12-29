import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { validPack } from '../../src/story/pack';
import { read } from './reader';

async function flowers(order: 'exchange' | 'roofs', gift: 'one-each' | 'market-box' | 'skip', quit = 0) {
  const plan = ['green', 'drawer-card', 'read-peaches', order, 'laundry', '314', 'wait', 'divide', 'roof', 'pairs', gift];
  const stops = [gift === 'skip' ? 'last-nine' : 'tomato', 'last-nine', 'book', 'soup-news'];
  return read(83, { fullCampaign: true, through: 'home-service', quit,
    lean: (cs, w) => w.has('ada-ticket') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => stops.find(id => ids.includes(id)) });
}

test('the library lends two seeds to a divided family, even when all six jars are still below', async () => {
  const trip = await flowers('exchange', 'one-each', 0.17);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['porchlight', 'heard-flowers', 'city-divide', 'one-each', 'barbara-here']));
  const lines = trip.lines.join(' ');
  expect(lines).toContain('in the hem of my coat');
  expect(lines).toContain('truck book');
  expect(cityPapers(trip.tale).find(f => f.name === 'Porchlight tomatoes')?.text).toContain('Barbara');
  expect(trip.tale.pack?.filter(f => f.id === 'glasshouse')).toEqual([{ id: 'glasshouse', source: 'May Flowers', stamp: 'sprint', scene: 'market' }]);
  expect(validPack(trip.tale)).toBe(true);
  expect((await flowers('exchange', 'one-each')).tale).toEqual(trip.tale);
});

test('without a call to Car Three, May recognizes her mother’s writing at the market', async () => {
  const trip = await flowers('roofs', 'market-box', 0.13);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).not.toContain('shift-exchange');
  expect(trip.tale.flags).not.toContain('heard-flowers');
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['porchlight', 'market-box', 'porchlight-up']));
  expect(trip.lines.join(' ')).toContain('the tail on the P');
  expect(cityPapers(trip.tale).find(f => f.name === 'Porchlight tomatoes')?.text).toContain('market');
  expect(trip.tale.pack?.find(f => f.id === 'glasshouse')?.stamp).toBe('aid');
  expect(validPack(trip.tale)).toBe(true);
});

test('a missed visit leaves a packet for the sisters without awarding the greenhouse', async () => {
  const trip = await flowers('exchange', 'skip', 0.19);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('porchlight-post');
  expect(trip.tale.flags).not.toContain('barbara-here');
  expect(trip.tale.pack?.map(f => f.source) ?? []).not.toContain('May Flowers');
  expect(cityPapers(trip.tale).find(f => f.name === 'Porchlight tomatoes')?.text).toContain('post');
});

for (const give of ['class-sunday', 'keep-sunday', 'home', 'skip']) {
  test('one eye of Early Sunday travels independently of the hill cart · ' + give, async () => {
    const home = give === 'home';
    const plan = ['green', 'drawer-card', 'read-peaches', 'exchange', 'laundry', '314', 'wait', 'divide', 'roof', 'pairs',
      'one-each', 'operators', 'cart-flock', 'leave-high', home ? 'keep-sunday' : give, 'whale-gull',
      'pipe-silver', 'clock-deal', home ? 'glass-ask' : 'glass-sunday', 'glass-ask'];
    const stops = ['tomato', 'last-nine', ...(give === 'skip' ? [] : ['seed']), 'cart', 'pick-up', 'library', 'six', 'inspect-silver', 'soup-news', 'party-whale'];
    const journey = (quit: number) => read(83, { fullCampaign: true, through: 'home-service', quit,
      lean: (cs, w) => w.has('ada-ticket') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
      visit: ids => stops.find(id => ids.includes(id)) });
    const trip = await journey(0.14), f = trip.tale.flags;
    expect(trip.problems).toEqual([]);
    expect((await journey(0)).tale).toEqual(trip.tale);
    expect(f).toEqual(expect.arrayContaining(['high-seed', 'clock-deal', 'staying-late', 'joe-offer']));
    expect(f).not.toContain('rescued-seed');
    expect(f.includes('sunday-eye')).toBe(give !== 'skip');
    expect(f.includes('class-sunday')).toBe(give === 'class-sunday');
    expect(f.includes('glass-sunday')).toBe(give === 'keep-sunday');
    expect(f.includes('glass-ask')).toBe(give !== 'keep-sunday');
    const note = cityPapers(trip.tale).find(p => p.name === 'Early Sunday');
    expect(f.includes('sunday-home')).toBe(home);
    if (give === 'skip') expect(note).toBeUndefined();
    else if (home) expect(note?.text).toContain('August');
    else expect(note?.text).toContain(give === 'class-sunday' ? 'milk carton' : 'gravy boat');
    expect(f).toContain('whale-reply');
    expect(trip.lines.some(s => s.includes('five leaves'))).toBe(give === 'class-sunday');
    expect(trip.lines.some(s => s.includes('sitting at the window with her fork'))).toBe(give === 'keep-sunday');
    if (give === 'class-sunday') expect(note?.text).toContain('Pearl');
    expect(trip.tale.pack?.filter(p => p.id === 'glasshouse')).toHaveLength(1);
    expect(validPack(trip.tale)).toBe(true);
  });
}
