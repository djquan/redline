import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

const stops = ['coil', 'river-phone', 'pots', 'gate', 'plates', 'seed', 'flock', 'cart'];

test('each of the three crews can guarantee a different load and leave a different trail on the hill', async () => {
  const delivered = new Set<string>(), left = new Set<string>(), seen = new Set<string>();
  for (let seed = 1; seed <= 16; seed++) {
    const trip = await read(seed, { fullCampaign: true, through: 'common', quit: 0.11,
      visit: ids => stops.find(id => ids.includes(id)),
      lean: (cs, w) => !w.has('driver-lesson') ? undefined : [
        ['divers', 'operators', 'riggers'][seed % 3]!, 'riggers', 'nest', 'birth-ask', 'coat-mark',
        ['cart-flock', 'cart-seed', 'cart-plates'][Math.floor(seed / 3) % 3]!, 'leave-high',
      ].find(id => cs.some(c => c.id === id)) });
    const { tale: t } = trip, has = (k: string) => t.flags.includes(k);
    expect(trip.problems).toEqual([]);
    expect(t.flags).toEqual(expect.arrayContaining(['hill-safe', 'hill-photo', 'birth-ask', 'saw-flagman', 'hill-loaded']));
    const cargo = has('crew-operators') ? 'plates' : has('crew-divers') ? 'seed' : 'flock';
    expect(has('rescued-' + cargo)).toBe(true);
    delivered.add(cargo);
    expect(has('coat-mark')).toBe(has('selas-coat'));
    expect(has('coat-aboard')).toBe(false);
    const empty = ['seed', 'flock', 'plates'].filter(k => has('high-' + k));
    expect(empty).toHaveLength(1);
    expect(has('rescued-' + empty[0])).toBe(false);
    expect(t.flags.filter(k => k.startsWith('rescued-') && ['seed', 'flock', 'plates'].includes(k.slice(8)))).toHaveLength(2);
    left.add(empty[0]!);
    const manifest = cityPapers(t).find(p => p.name === 'The list from Low Fell')!;
    seen.add(manifest.text);
  }
  expect(delivered.size).toBe(3);
  expect(left.size).toBe(3);
  expect(seen.size).toBe(3);
});

test.each([['chimney', 0], ['sledge', 0], ['roll', 0], ['roll', 1]] as const)('one last trip by %s with luck %i', async (method, luck) => {
  const trip = await read(102, { fullCampaign: true, through: 'common', quit: 0.15, luck,
    visit: ids => stops.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('driver-lesson') ? ['operators', 'nest', 'coat-aboard', 'cart-seed', method === 'roll' ? 'try-flock' : method].find(id => cs.some(c => c.id === id)) : undefined });
  const { tale: t } = trip, has = (k: string) => t.flags.includes(k);
  expect(trip.problems).toEqual([]);
  expect(t.flags).toEqual(expect.arrayContaining(['thimble', 'hill-safe', 'hill-photo', 'rescued-seed', 'rescued-plates']));
  expect(has('coat-aboard')).toBe(has('selas-coat'));
  expect(has('rescued-flock')).toBe(method !== 'roll' || luck === 1);
  expect(has('high-flock')).toBe(!has('rescued-flock'));
  expect(has('rope-used')).toBe(method === 'sledge');
  expect(cityPapers(t).some(p => p.name === 'Kavi’s coil of rope')).toBe(method !== 'sledge');
});

test.each(['leave-high', 'try-flock', 'chimney'])('the work party takes the right map after %s', async method => {
  const journey = (quit: number) => read(102, { fullCampaign: true, quit, luck: 0,
    visit: ids => stops.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('driver-lesson') ? ['operators', 'nest', 'coat-aboard', 'cart-seed', method].find(id => cs.some(c => c.id === id)) : undefined });
  const trip = await journey(0), resumed = await journey(0.16);
  expect([trip.problems, resumed.problems]).toEqual([[], []]);
  expect(resumed.tale).toEqual(trip.tale);
  const cache = method !== 'chimney';
  expect(trip.tale.flags.includes('high-flock')).toBe(cache);
  expect(trip.tale.flags.includes('map-aboard')).toBe(cache);
  expect(trip.lines.some(l => l.includes('my best whistle'))).toBe(cache);
  expect(cityPapers(trip.tale).some(p => p.text.includes('Pella has your map'))).toBe(cache);
});
