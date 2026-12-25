import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { arrange } from '../../src/rules/goals';
import { Grid, distance, key, reachable } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { SCENES, seat } from '../../src/world/scenes';
import { act, drive, foe, hero } from './harness';

const opening = () => {
  const a = hero('maren'), b = hero('pip'), monster = foe('giant-rat');
  a.pos = { x: 1, y: 3 }; b.pos = { x: 2, y: 3 }; monster.pos = { x: 15, y: 4 };
  const e = new Encounter(new Grid(17, 10), [a, b, monster], new SeededRng(5), { dim: true, lamps: [] }, { goal: { kind: 'signal' } });
  return { e, a, b, monster };
};

test('the switches a traveller saw before the fight stay on the same squares', () => {
  const sites = [{ x: 5, y: 4 }, { x: 8, y: 7 }] as const;
  const e = new Encounter(new Grid(17, 10), [hero('maren'), foe('giant-rat')], new SeededRng(5), { dim: true, lamps: [] }, { goal: { kind: 'signal', sites } });
  expect(e.signals).toEqual(sites.map(at => ({ at, lit: false })));
});

test('two people can light the way out without landing a blow', () => {
  const { e, a, b, monster } = opening();
  expect(arrange(['giant-rat'], 'signal').goal).toEqual({ kind: 'signal' });
  expect(e.signals).toHaveLength(2);
  a.turn.actions = b.turn.actions = 3;
  const one = e.signals[0]!, two = e.signals[1]!;
  expect(e.isLit(one.at)).toBe(false);
  act(e, a, 'light-signal');
  expect(a.turn.actions).toBe(3);
  a.pos = one.at;
  act(e, a, 'light-signal');
  expect(a.turn.actions).toBe(2);
  expect(e.isLit(one.at)).toBe(true);
  expect(e.winner).toBeUndefined();
  act(e, a, 'light-signal');
  expect(a.turn.actions).toBe(2);
  b.pos = { x: two.at.x - 1, y: two.at.y };
  act(e, b, 'light-signal');
  expect(e.winner).toBe('party');
  expect(monster.hp).toBe(monster.maxHp);
});

test('no enemy or bystander can spend the signal action', () => {
  const { e, monster } = opening();
  monster.pos = e.signals[0]!.at;
  monster.turn.actions = 3;
  expect(actionsFor(e, monster).some(a => a.id === 'light-signal')).toBe(false);
  monster.side = 'party'; monster.guest = true;
  expect(actionsFor(e, monster).some(a => a.id === 'light-signal')).toBe(false);
});

test('the two signals are separated, repeatable and on reachable clear floor in every room', () => {
  for (const scene of Object.values(SCENES)) for (let seed = 1; seed <= 5; seed++) {
    const random = new SeededRng(seed);
    const party = seat(scene, 'party', [1,1,1,1], () => random.next());
    const [at] = seat(scene, 'foes', [2], () => random.next(), party);
    const t = new Timeline({ scene: scene.id, time: scene.times[0]!, seed, party: party.map((p,i) => ({ build: PREMADES[i]!, at: p })), foes: [{id:'giant-rat',at:at!}], goal:{ kind:'signal' } });
    const { grid, signals } = t.e;
    expect(signals).toHaveLength(2);
    const range = reachable({ grid, from: party[0]!, space: 1, budget: 2000, occupancy: () => 'free' });
    for (const { at } of signals) {
      expect(range.has(key(at)), scene.id).toBe(true);
      expect(grid.at(at)?.hazard).toBeUndefined();
      expect(t.e.occupant(at)).toBeUndefined();
    }
    expect(distance(signals[0]!.at, signals[1]!.at), scene.id).toBeGreaterThanOrEqual(20);
    expect(Timeline.resume(structuredClone(t.save())).e.signals).toEqual(signals);
  }
});

test('eliminating the opposition remains a way to win', () => {
  const { e, monster } = opening();
  monster.hp = 0; monster.dead = true;
  expect(drive(e.run()).result).toBe('party');
});
