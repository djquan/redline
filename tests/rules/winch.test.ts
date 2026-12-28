import { winchRoute } from '../../src/rules/signals';
import { freshTurn } from '../../src/rules/creature';
import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { won } from '../../src/game/outcome';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { arrange } from '../../src/rules/goals';
import { Grid, key, reachable } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { SCENES, seat } from '../../src/world/scenes';
import { autoplay, drive, foe, hero } from './harness';

function gate() {
  const a = hero('maren'), b = hero('pip'), rat = foe('giant-rat');
  a.pos = { x: 3, y: 2 }; b.pos = { x: 3, y: 3 }; rat.pos = { x: 95, y: 3 };
  const e = new Encounter(new Grid(98, 6), [a, b, rat], new SeededRng(7), undefined,
    { goal: { kind: 'winch', sites: [a.pos, b.pos] } });
  return { e, a, b, rat };
}

test('one pull per round regardless of numbers or initiative, no need to hurt anyone', () => {
  const { e, rat } = gate();
  const { events, result } = drive(e.run(), ask => ask.kind === 'turn' ? { action: 'end' } : false);
  expect(result).toBe('party');
  expect(e.round).toBe(2);
  expect(events.filter(ev => ev.t === 'winch')).toHaveLength(2);
  expect(rat.hp).toBe(rat.maxHp);
  expect(won(e)).toContain('catch holds');
});

test('a round off the winch does not erase a pull, another hero can finish it', () => {
  const { e, a, b } = gate();
  const { events } = drive(e.run(), ask => {
    if (ask.kind !== 'turn') return false;
    const c = e.get(ask.id);
    if (e.round === 2 && c.pos.x === 3) return { action: 'stride', target: { point: { x: 2, y: c.pos.y } } };
    if (e.round === 3 && c === b && b.pos.x === 2) return { action: 'stride', target: { point: { x: 3, y: 3 } } };
    return { action: 'end' };
  });
  expect(e.round).toBe(3);
  expect(events.filter(ev => ev.t === 'winch')).toEqual([{ t: 'winch', id: a.id }, { t: 'winch', id: b.id }]);
});

test('guests, foes and incapacitated heroes cannot hold the winch', () => {
  const { e, a, b, rat } = gate();
  b.guest = true;
  a.effects.push({ id: 'sleep', name: 'Sleep', source: rat.id, condition: { id: 'unconscious', value: 1 } });
  expect(e.operator).toBeUndefined();
  a.effects = []; a.hp = 0;
  expect(e.operator).toBeUndefined();
  a.pos = rat.pos; rat.pos = e.winch[0]!;
  expect(e.operator).toBeUndefined();
});

test('clearing the opposition also opens the gate', () => {
  const { e, rat } = gate();
  rat.hp = 0; rat.dead = true;
  expect(drive(e.run()).result).toBe('party');
  expect(e.pulls).toBe(0);
  expect(won(e)).toContain('in peace');
});

test('computer-controlled heroes take a long detour to hold the winch', () => {
  const { e, a, b, rat } = gate();
  a.pos = { x: 15, y: 2 }; b.pos = { x: 15, y: 3 };
  expect(drive(e.run(), autoplay(e)).result).toBe('party');
  expect(e.pulls).toBe(2);
  expect(rat.hp).toBe(rat.maxHp);
});

test('every board gets a clear four-square winch and a repeatable battle plan', () => {
  for (const scene of Object.values(SCENES)) {
    const rng = new SeededRng(732);
    const party = seat(scene, 'party', [1,1,1,1], () => rng.next());
    const [at] = seat(scene, 'foes', [2], () => rng.next(), party);
    const { goal } = arrange(['giant-rat'], 'winch');
    const t = new Timeline({ scene: scene.id, time: scene.times[0]!, seed: 723, party: party.map((p,i) => ({ build: PREMADES[i]!, at: p })), foes: [{id:'giant-rat',at:at!}], goal });
    const { grid, winch } = t.e;
    expect(winch, scene.id).toHaveLength(4);
    const range = reachable({ grid, from: party[0]!, space: 1, budget: 2000, occupancy: () => 'free' });
    for (const spot of winch) {
      expect(range.has(key(spot)), scene.id).toBe(true);
      expect(grid.at(spot)?.hazard).toBeUndefined();
      expect(t.e.occupant(spot)).toBeUndefined();
    }
    expect(Timeline.resume(structuredClone(t.save())).e.winch).toEqual(winch);
  }
});

test('Find chooses an open winch square, charging only for movement, and stops offering moves once it is held', () => {
  const { e, a, b, rat } = gate();
  a.pos = { x: 9, y: 2 };
  b.pos = { x: 19, y: 3 };
  a.turn = freshTurn(3);
  b.turn = freshTurn(3);
  rat.pos = e.winch[0]!;
  const route = winchRoute(e, a)!;
  expect(route.to).toEqual(e.winch[1]);
  expect(route.cost).toBe(route.legs.length);
  expect(route.ready).toBe(true);
  expect(e.pulls).toBe(0);
  expect(e.operator).toBeUndefined();
  a.pos = route.to;
  expect(e.operator).toBe(a);
  expect(winchRoute(e, b)).toBeUndefined();
  a.hp = 0;
  expect(winchRoute(e, b)).toBeUndefined();
  rat.pos = { x: 0, y: 1 };
  b.turn = freshTurn(1);
  const part = winchRoute(e, b)!;
  expect(part.ready).toBe(false);
  expect(part.legs).toHaveLength(1);
  expect(part.to.x).toBeLessThan(b.pos.x);
});
