import { expect, test } from 'vitest';
import { ANCESTRIES } from '../../src/rules/data/options';
import { cityPapers } from '../../src/story/network-notes';
import { read, type Lean } from './reader';

const visit = (ids: string[]) => ['slate', 'table', 'cases', 'shift'].find(id => ids.includes(id));
const choose = (...plan: string[]): Lean => cs => plan.find(id => cs.some(c => c.id === id));
const signs: Record<string, string> = { human: 'kettle', dwarf: 'mitten', goblin: 'chair', halfling: 'pear', orc: 'nest', elf: 'moon' };

test.each(Object.keys(ANCESTRIES))('a %s traveller can leave a sign from home and find it on the porter’s door', async ancestry => {
  const sign = 'welcome-' + signs[ancestry];
  const plan = { ancestry, fullCampaign: true, visit, lean: choose(sign, 'case-chain') };
  const trip = await read(164, plan);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining([sign, 'case-chain', 'loft-chalk', 'first-arrival']));
  expect(trip.lines.some(line => line.includes('Number Six last night'))).toBe(true);
  const item = cityPapers(trip.tale).find(p => p.name === 'Room for one more');
  expect(item?.text).toContain(signs[ancestry]);
  expect(item?.text).toContain('porter');
  const resumed = await read(164, { ...plan, quit: 0.19 });
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(trip.tale);
});

test('the Bells can keep their kitchen to themselves', async () => {
  const trip = await read(164, { fullCampaign: true, visit, lean: choose('slate-blank', 'case-chain', 'sort') });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('slate-blank');
  expect(trip.tale.flags).not.toContain('case-chain');
  expect(trip.tale.flags).not.toContain('loft-chalk');
  expect(cityPapers(trip.tale).some(p => p.name === 'Room for one more')).toBe(false);
});

test('when the houses go, the welcome sign reaches the flats without taking up the last space on the bus', async () => {
  const trip = await read(95, { fullCampaign: true, quit: 0.13, ancestry: 'human', visit,
    lean: choose('welcome-kettle', 'laundry', 'roofs', 'vote', 'flats', 'plank') });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['moved-street', 'salvage-plank', 'loft-chalk']));
  expect(trip.lines.some(l => l.includes('drew the kettle again'))).toBe(true);
  expect(trip.lines.some(l => l.includes('Number Six last night. Above the laundry'))).toBe(true);
  expect(trip.lines.some(l => l.includes('loose brick'))).toBe(false);
});

test.each(['case-hum', 'case-clink', 'case-paw'])('the clinic gets its medicine whichever case you lift first · %s', async id => {
  const plan = { fullCampaign: true, through: 'evening-hour', visit, lean: choose('sort', id, 'laundry', 'pockets', 'refund', 'tonic-boot', 'find-boot') };
  const trip = await read(164, plan);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['clinic-load', 'clinic-rooms']));
  expect(trip.lines.some(line => line.includes('count the bottles'))).toBe(true);
  expect(trip.lines.filter(line => line.includes('Eight silver from the clinic'))).toHaveLength(1);
  expect(trip.tale.flags.includes('tonic')).toBe(id === 'case-clink');
  expect(trip.lines.some(line => line.includes('night nurse’s shoes'))).toBe(id === 'case-clink');
  expect(trip.tale.flags.includes('tonic-boot')).toBe(id === 'case-clink');
  expect(trip.lines.some(line => line.includes('bed went to the night nurse'))).toBe(true);
  const resumed = await read(164, { ...plan, quit: 0.21 });
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(trip.tale);
});
