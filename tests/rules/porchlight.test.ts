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
