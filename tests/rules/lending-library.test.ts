import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { deliveries } from '../../src/story/lending-library';
import { World, newTale } from '../../src/story/world';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

test('the overnight loan lasts past Thursday and Winnie brings her own page on Saturday', async () => {
  const travel = (quit: number) => read(83, {
    fullCampaign: true, through: 'birthday', quit,
    visit: ids => ['pick-up', 'library', 'party-whale'].find(id => ids.includes(id)),
    lean: options => options.find(c => c.id === 'whale-boat')?.id,
  });
  const trip = await travel(0);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['whale-boat', 'whale-reply', 'bells-home', 'nine-today']));
  expect(trip.lines.filter(s => s.includes('Dear Pearl'))).toHaveLength(1);
  expect(cityPapers(trip.tale).find(p => p.name === 'Winnie’s library card')?.text).toContain('Friday');
  const resumed = await travel(0.15);
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(trip.tale);
});

test('only the readers in the room can teach Winnie their new trick', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('pip'); w.join('grukka'); w.join('maren');
  w.tale.level = 9;
  const offered = () => deliveries(w).map(c => c.id);
  expect(offered()).toEqual(['whale-boat', 'whale-gull']);
  w.grow({ you: 'all-aboard', pip: 'through-service', grukka: 'iron-rail', maren: 'all-aboard' });
  expect(offered()).toEqual(['whale-song', 'whale-tram', 'whale-sub', 'whale-boat', 'whale-gull']);
  w.muster(['grukka']);
  expect(offered()).toEqual(['whale-song', 'whale-sub', 'whale-boat', 'whale-gull']);
  expect(deliveries(w).find(c => c.id === 'whale-sub')?.why).toContain('Grukka');
});
