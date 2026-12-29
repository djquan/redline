import { expect, test } from 'vitest';
import { SHIFT_CREW } from '../../src/rules/time-cards';
import { workers } from '../../src/story/relief-shift';
import { buildGrid, SCENES } from '../../src/world/scenes';
import { cityPapers } from '../../src/story/network-notes';
import { read, type Lean } from './reader';

test('each time card has an owner standing on clear floor at Furnace No. 3', () => {
  const grid = buildGrid(SCENES.kiln!);
  const shift = workers('hands');
  expect(shift).toHaveLength(23);
  expect(shift.map(w => w.name)).toEqual(SHIFT_CREW);
  expect(new Set(shift.map(w => w.id)).size).toBe(23);
  for (const worker of shift) {
    expect(grid.open(worker.at), worker.name).toBe(true);
    expect(worker.holding?.main).toBe('shift-card');
  }
});

for (const route of ['strike', 'furnace']) test('Rosa clocks out the crew and shows you the lift · ' + route, async () => {
  const plan = ['orange', route, 'pipe-orange', 'march', 'pipe-silver', 'cross-orange', 'heel-vent'];
  const lean: Lean = (cs, w) => w.has('ada-ticket') ? plan.find(id => cs.some(c => c.id === id)) : undefined;
  const play = { fullCampaign: true, through: 'signal-box', lean,
    visit: (ids: string[]) => ['ledger', 'inspect-orange', 'inspect-silver'].find(id => ids.includes(id)) };
  const trip = await read(83, play);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['rosa-map', 'shift-change', 'turbine', 'boot-vent', 'cross-orange', 'free-hand']));
  expect(trip.fights.some(f => f.foes[0]?.id === 'night-shift')).toBe(false);
  expect(trip.lines.join(' ')).toContain('twenty-three pairs');
  expect(cityPapers(trip.tale).find(item => item.name === 'Rosa’s insoles')?.text).toContain('lift');
  const resumed = await read(83, { ...play, quit: 0.18 });
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(trip.tale);
});

test('a different settlement leaves the boot maps with the crew', async () => {
  const trip = await read(14, { fullCampaign: true, through: 'line-1', lean: (cs, w) => w.has('ada-ticket')
    ? ['orange', 'memory', 'morning-seat'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.tale.flags).toContain('orange-forgot');
  expect(cityPapers(trip.tale).find(item => item.name === 'Rosa’s insoles')).toBeUndefined();
});
