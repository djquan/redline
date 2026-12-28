import { expect, test } from 'vitest';
import { FINDS } from '../../src/rules/boons';
import { World } from '../../src/story/world';
import { gear } from '../../src/story/pack';
import { arena, drive, foe } from './harness';
import { read } from './reader';

test('the kitchen trunk gives one party member a working doorstop, including after reloading', async () => {
  const trip = await read(37, {
    fullCampaign: true, through: 'heavy-cup', quit: 0.16,
    visit: ids => ['trunk', 'clock', 'heights'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('plover-trunk') ? cs.find(c => c.id === w.you.id)?.id : undefined,
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['ada-home', 'plover-trunk', 'clock-read', 'measured', 'market-hearing']));
  expect(Object.values(trip.tale.finds).flat().filter(f => f === 'doorstop')).toHaveLength(1);
  expect(FINDS).not.toContain('doorstop');
  const w = new World(trip.tale), build = w.party()[0]!;
  const { c } = gear(w.tale, build), attacker = foe('zombie-brute');
  const e = arena([[attacker, 4, 5], [c, 5, 5]]);
  const pit = { name: 'the pit', dice: '2d6', type: 'bludgeoning', dc: 20, falls: 'tumbles' } as const;
  e.grid.at({ x: 7, y: 5 })!.hazard = pit;
  expect(e.shoved(attacker, c, 10)).toEqual({ path: [c.pos] });
  drive(e.push(attacker, c, 10));
  expect(c.pos).toEqual({ x: 5, y: 5 });
  c.feats.delete('doorstop');
  expect(e.shoved(attacker, c, 10).hazard).toBe(pit);
});

test('help from the neighbors, a truck and breaking the jaw have different consequences', async () => {
  for (const [job, flag] of [['line', 'crew-help'], ['crane', 'lost-truck'], ['jaw', 'jaw-broken']] as const) {
    const trip = await read(8, {
      fullCampaign: true, through: 'heavy-cup',
      lean: (cs, w) => w.has('ada-ticket') ? ['low', 'tenants', job, 'count'].find(id => cs.some(c => c.id === id)) : undefined,
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['neighbors-called', flag, 'ada-home', 'pledge-count']));
    expect(trip.fights.some(f => f.chapter === 'plover-street')).toBe(job === 'jaw');
  }
});
