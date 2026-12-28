import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { key } from '../../src/rules/grid';
import { fit, introduce } from '../../src/rules/monster';
import { validPack } from '../../src/story/pack';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { arena, drive, foe, hero } from './harness';
import { read } from './reader';

test('the Washhouse wades at full speed and its claw sweeps a hero off the winch', () => {
  const crab = foe('hearth-crab'), c = hero('maren'), e = arena([[crab, 4, 5], [c, 6, 5]]);
  const water = buildGrid(SCENES.lowfell!).at({ x: 8, y: 5 })!.difficult;
  expect(water).toBe('water');
  const next = { x: 3, y: 5 };
  e.grid.at(next)!.difficult = water!;
  expect(e.walks(crab, 5).has(key(next))).toBe(true);
  crab.feats.delete('river-stride');
  expect(e.walks(crab, 5).has(key(next))).toBe(false);
  expect(e.walks(crab, 10).has(key(next))).toBe(true);
  expect(RUN_FOES.some(f => f.id === 'hearth-crab')).toBe(false);
  expect(e.soak(crab, [{ type: 'cold', amount: 5 }]).total).toBe(10);
  expect(e.soak(crab, [{ type: 'piercing', amount: 5 }]).total).toBe(1);
  drive(e.land(crab, crab.attacks[0]!, c, [{ type: 'bludgeoning', amount: 1 }], false));
  expect(c.pos).toEqual({ x: 7, y: 5 });
});

test.each([
  ['nest', 0, 'thimble', false],
  ['sling', 0, 'rope-used', false],
  ['decoy', 1, 'crabs-spared', false],
  ['decoy', 0, 'took-winch', true],
  ['winch', 1, 'took-winch', true],
] as const)('Low Fell with %s and luck %i pays the chest once and opens the road', async (plan, luck, flag, fight) => {
  const trip = await read(31, { fullCampaign: true, through: 'low-fell', quit: 0.15, luck,
    visit: ids => ['coil', 'mill-box', 'pots', 'wheel', 'gate'].find(id => ids.includes(id)),
    lean: (_, w) => w.has('mill-bank') ? plan : undefined });
  const t = trip.tale;
  expect(trip.problems).toEqual([]);
  expect(t.flags).toEqual(expect.arrayContaining(['mill-open', 'mill-chest', 'crab-young', 'mill-wheel', flag]));
  expect(t.flags.includes('sela-home')).toBe(t.ending === 'dean' || t.ending === 'nonstop' || t.letter?.id === 'dean');
  expect(t.flags.includes('selas-coat')).toBe(!t.flags.includes('sela-home'));
  const battle = trip.fights.find(f => f.chapter === 'low-fell');
  expect(!!battle).toBe(fight);
  if (battle) {
    expect(battle.goal).toMatchObject({ kind: 'winch' });
    for (const n of [1, 2, 3, 4]) expect(introduce(battle.foes, n, 9)).toEqual(fit(battle.foes, n, 9));
  }
  const save = fresh();
  save.tale = t;
  save.trail.tale = structuredClone(t);
  const restored = importSave(JSON.stringify(save)).tale!;
  expect(validPack(restored)).toBe(true);
  const gifts = restored.pack?.filter(f => f.source === 'Mill chest');
  expect(gifts).toHaveLength(1);
  expect(gifts![0]?.stamp).toBeTruthy();
});
