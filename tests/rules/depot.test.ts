import { cityPapers } from '../../src/story/network-notes';
import { fit } from '../../src/rules/monster';
import { expect, test } from 'vitest';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { arena, foe, hero } from './harness';
import { read } from './reader';

test('a ticket hound catches a runner, takes extra electrical damage and stays out of old seeded runs', () => {
  const c = foe('ticket-hound'), e = arena([[c, 3, 3], [hero('pip'), 4, 4]]);
  expect(c.look.body).toBe('punch-dog');
  expect(c.attacks[0]?.onHit).toBe('grab');
  expect(c.speed).toBe(35);
  expect(RUN_FOES.some(f => f.id === 'ticket-hound')).toBe(false);
  expect(e.soak(c, [{ type: 'electricity', amount: 8 }]).total).toBe(12);
  expect(e.soak(c, [{ type: 'slashing', amount: 8 }]).total).toBe(5);
  expect(e.soak(c, [{ type: 'mental', amount: 8 }]).total).toBe(0);
});

test('the lift decision changes what is waiting below even after a reload', async () => {
  for (const [motion, result, jobs] of [
    ['flats', 'last-tile', ['laundry', 'exchange']], ['roof', 'crew-off', ['laundry', 'roofs']],
    ['divide', 'sack-letters', ['exchange', 'roofs']], ['brake', 'riders-walked', ['exchange', 'laundry']],
  ] as const) {
    const trip = await read(52, { fullCampaign: true, through: 'depot', quit: 0.15,
      lean: (cs, w) => w.has('market-hearing') ? [...jobs, 'vote', motion, 'dog-test', 'blank', 'letters'].find(id => cs.some(c => c.id === id)) : undefined });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.level).toBe(8);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['city-' + motion, result, 'met-driver', 'hound-friend']));
    expect(trip.tale.flags.includes('lift-jammed')).toBe(motion === 'brake');
    expect(trip.fights.some(f => f.chapter === 'depot')).toBe(false);
  }
});

test('the signal route puts both lamps outside the service pits', async () => {
  const trip = await read(8, { fullCampaign: true, through: 'depot', quit: 0.14,
    lean: cs => cs.find(c => c.id === 'dog-race')?.id });
  expect(trip.problems).toEqual([]);
  const run = trip.fights.find(f => f.chapter === 'depot');
  expect(run?.level).toBe(7);
  expect(run?.goal?.kind).toBe('signal');
  expect(fit(run!.foes, 1, 7).map(role => role.name)).toEqual(['Clancy', 'Chad']);
  const g = buildGrid(SCENES.depot!);
  if (run?.goal?.kind !== 'signal') throw new Error('missing signals');
  for (const at of run.goal.sites!) {
    expect(g.open(at)).toBe(true);
    expect(g.at(at)?.hazard).toBeFalsy();
  }
});

test.each([
  ['count', 'empty-cabs', 'pa', 'Ilyrene was right'],
  ['cut', 'cold-air', 'pa', 'brass key'],
  ['answer', 'tapping-back', 'pass-taps', 'wedding ring'],
  ['answer', 'tapping-back', 'lantern', 'last car'],
] as const)('under Plover, %s leads to %s and a way out of Car Three', async (action, flag, help, reply) => {
  const route = ['exchange', 'laundry', 'vote', 'brake', action, 'dog-test', 'blank', help];
  const rescue = (quit: number) => read(52, { fullCampaign: true, bring: 'ilyrene', through: 'depot', quit,
    lean: (options, w) => w.has('market-hearing') ? route.find(id => options.some(c => c.id === id)) : undefined });
  const trip = await rescue(0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['city-brake', flag, 'riders-walked', 'lift-jammed', 'walk-' + help]));
  expect(trip.lines.join(' ')).toContain(reply);
  const paper = cityPapers(trip.tale).find(p => p.name === 'Car Three');
  expect(paper?.text).toContain(help === 'pass-taps' ? 'wedding ring' : help === 'pa' ? 'loudspeaker' : 'lamplight');
  expect((await rescue(0)).tale).toEqual(trip.tale);
});
