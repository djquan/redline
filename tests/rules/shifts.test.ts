import { expect, test } from 'vitest';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { cityPapers } from '../../src/story/network-notes';
import { validPack } from '../../src/story/pack';
import { SHIFTS } from '../../src/story/shifts';
import { arena, foe, hero } from './harness';
import { read } from './reader';

test('runaway washers respect damage types without changing the Last Train roster', () => {
  const c = foe('spin-cycle'), e = arena([[c, 3, 3], [hero('maren'), 4, 4]]);
  expect(c.look.body).toBe('washer');
  expect(RUN_FOES.some(f => f.id === 'spin-cycle')).toBe(false);
  expect(e.soak(c, [{ type: 'electricity', amount: 10 }]).total).toBe(15);
  expect(e.soak(c, [{ type: 'piercing', amount: 10 }]).total).toBe(7);
  expect(e.soak(c, [{ type: 'mental', amount: 10 }]).total).toBe(0);
  expect(c.attacks[0]?.onHit).toBe('knockdown');
});

test('all six shift orders lead to the same level with the right allies and surviving reloads', async () => {
  for (const a of SHIFTS) for (const b of SHIFTS) {
    if (a === b) continue;
    const plan = [a.id, b.id, 'refund', 'splice', '314', 'live'];
    const trip = await read(81, {
      fullCampaign: true, through: 'shift-2', quit: 0.19,
      lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
      visit: ids => ['soap', 'flower', 'cord'].find(id => ids.includes(id)),
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.level).toBe(7);
    expect(trip.tale.flags.filter(f => f.startsWith('shift-'))).toEqual(['shift-' + a.id, 'shift-' + b.id]);
    for (const [job, flag] of [['laundry', 'suds-open'], ['exchange', 'live-witness'], ['roofs', 'high-rail']] as const) {
      expect(trip.tale.flags.includes(flag)).toBe(a.id === job || b.id === job);
    }
    expect(trip.fights.some(f => f.chapter.startsWith('shift-'))).toBe(false);
  }
});

test('the Works lamps are on open ground and the rooftop trolley starts on its own track', async () => {
  const trip = await read(17, {
    fullCampaign: true, through: 'shift-2',
    lean: (cs, w) => w.has('ada-ticket') ? ['orange', 'furnace', 'roofs', 'lights'].find(id => cs.some(c => c.id === id)) : undefined,
  });
  for (const scene of ['kiln', 'roofs']) {
    const grid = buildGrid(SCENES[scene]!);
    const goal = trip.fights.find(f => f.scene === scene)?.goal;
    if (scene === 'roofs') {
      if (goal?.kind !== 'trolley') throw new Error('Missing trolley');
      const cart = SCENES.roofs!.props.find(p => p.prop === 'ballast-wagon')!;
      expect(goal.start).toEqual({ x: cart.x, y: cart.y });
      for (let i = 0; i < 8; i++) expect(grid.open({ x: cart.x + i, y: cart.y })).toBe(i >= 2);
      continue;
    }
    if (goal?.kind !== 'signal' || !goal.sites || !goal.belt) throw new Error('Missing lamps or belt in ' + scene);
    for (const site of Object.values(goal.belt).flat()) expect(grid.open(site)).toBe(true);
    for (const site of goal.sites) expect(grid.open(site)).toBe(true);
  }
});

test('both pairs of brake stands leave the trolley rail free and the west crank shelters Kavi', () => {
  const grid = buildGrid(SCENES.roofs!);
  for (const x of [8, 13]) for (const y of [7, 9]) {
    expect(grid.at({ x, y })).toMatchObject({ blocked: true, cover: true, sight: false });
  }
  for (let x = 1; x < 21; x++) for (const y of [3, 4]) expect(grid.open({ x, y })).toBe(true);
  const east = { x: 16, y: 6 }, west = { x: 7, y: 7 };
  expect(grid.open(west)).toBe(true);
  expect(grid.coverBetween(east, west)).toBe(true);
  expect(grid.sees(east, west)).toBe(true);
  for (let x = 7; x <= 14; x++) expect(grid.open({ x, y: 6 })).toBe(true);
});

test('both clues at Suds lead to a found pair and one Tin Snail, even after a wrong match or a reload', async () => {
  for (const first of ['soap', 'pipes']) for (const wrong of [false, true]) {
    const picks = ['laundry', 'more-suds', 'match-sock', ...(wrong ? ['dots'] : []), 'stripes'];
    const trip = await read(81, { fullCampaign: true, through: 'shift-1', quit: 0.19,
      lean: (cs, w) => w.has('market-hearing') ? picks.find(id => cs.some(c => c.id === id)) : undefined,
      visit: ids => [first, 'soap', 'pipes'].find(id => ids.includes(id)),
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['suds-coin', 'suds-pipe', 'matched-pair', 'suds-open', 'shift-laundry']));
    expect(trip.lines.some(l => l.includes('polka dots'))).toBe(wrong);
    expect(trip.fights.some(f => f.scene === 'laundry')).toBe(false);
    expect(trip.tale.pack?.filter(item => item.id === 'snail')).toEqual([{ id: 'snail', stamp: 'sprint', source: 'Suds on Eighth', scene: 'laundry' }]);
  }
});

test.each(['flower', 'wire'])('a second look after %s finds the lunch line and the little drummer exactly once', async first => {
  for (const heat of ['mild', 'hot']) {
    const plan = ['roofs', 'more-roof', 'lunch-' + heat, 'splice'];
    const trip = await read(81, { fullCampaign: true, through: 'shift-1', quit: 0.22,
      lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
      visit: ids => ids.includes('weight') ? [first, 'flower', 'wire'].find(id => ids.includes(id)) : undefined,
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['garden-wire', 'far-phone', 'lunch-' + heat, 'high-rail', 'shift-roofs']));
    expect(trip.tale.pack?.filter(f => f.id === 'bandstand')).toEqual([{
      id: 'bandstand', stamp: heat === 'hot' ? 'cargo' : 'aid', source: 'The High Road', scene: 'roofs',
    }]);
    expect(validPack(trip.tale)).toBe(true);
    expect(trip.fights.some(f => f.scene === 'roofs')).toBe(false);
  }
});

test('Sanjay remembers the three bells and brings the kitchen crew while half the train walks', async () => {
  const plan = ['roofs', 'more-roof', 'lunch-hot', 'crawl', 'laundry', 'vote', 'roof', 'brother'];
  const trip = await read(81, { fullCampaign: true, through: 'rescue', quit: 0.19,
    lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => ids.includes('weight') ? ['wire', 'flower'].find(id => ids.includes(id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['lunch-hot', 'city-roof', 'light-rail', 'market-crew', 'walkers-across']));
  expect(trip.lines.some(l => l.includes('Three bells'))).toBe(true);
  expect(cityPapers(trip.tale).find(p => p.name === 'The night hearing')?.text).toContain('high road');
  expect(trip.fights.some(f => f.scene === 'roofs')).toBe(false);
});
