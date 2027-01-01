import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { freshTurn } from '../../src/rules/creature';
import { lightChanges, lightPreview, orbPosition } from '../../src/rules/light';
import { randomBuild } from '../../src/rules/premades';
import { spottedAlong } from '../../src/rules/stealth';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const cast = 'cast:light:0', move = 'move-light:1';
const at = (x: number, y = 8) => ({ point: { x, y } });

function room(...dice: [number, number][]) {
  const c = hero('brannoch'), rival = foe('cultist');
  c.vision = rival.vision = 'normal';
  const e = arena([[c, 2, 8], [rival, 12, 8]], new LoadedDice(dice), 40);
  e.lighting.dim = true;
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  const preview = (id: string, x: number) => {
    const { aim } = action(id);
    if (aim.kind !== 'light') throw Error('Expected Light');
    return lightPreview(e, c, aim, at(x).point);
  };
  return { c, rival, e, action, preview };
}

test('placing an orb by an enemy removes only their concealment without targeting them', () => {
  const { c, rival, e, preview } = room(d20(20));
  act(e, rival, 'hide');
  expect(e.flatDc(c, rival)).toBe(11);
  expect(preview(cast, 12).lit).toEqual([rival]);
  expect(e.orbs).toEqual([]);
  expect(e.hiddenFrom(rival, c)).toBe(true);
  const { events } = act(e, c, cast, at(12));
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [], point: rival.pos }));
  expect(e.flatDc(c, rival)).toBe(0);
  expect(e.flatDc(rival, c)).toBe(5);
  expect(e.orbs[0]!.carrier).toBeUndefined();
  expect(c.turn.actions).toBe(1);
  expect(preview(move, 12)).toMatchObject({ orb: null, dim: [rival] });
  expect(act(e, c, move, at(12)).events[0]).toEqual({ t: 'move-light', id: c.id, slot: 1 });
  expect(c.turn.actions).toBe(0);
  expect(e.flatDc(c, rival)).toBe(5);
  expect(e.orbs).toEqual([]);
});

test('light cannot remove hiding afforded by cover or concealment caused by dazzled', () => {
  const { c, rival, e } = room(d20(20));
  e.grid.at(at(11).point)!.cover = true;
  act(e, rival, 'hide');
  act(e, c, cast, at(12));
  expect(e.hiddenFrom(rival, c)).toBe(true);
  e.reveal(rival);
  drive(e.afflict(c, 'dazzled', 1, rival));
  expect(e.flatDc(c, rival)).toBe(5);
});

test('the light follows its carrier through a walk, predicts spotting and can detach', () => {
  const { c, rival, e, preview } = room(d20(20));
  act(e, rival, 'hide');
  act(e, c, cast, at(2));
  const path = [2, 3, 4, 5, 6, 7, 8].map(x => at(x).point);
  expect(spottedAlong(e, c, path.slice(0, -1))).toEqual([]);
  expect(spottedAlong(e, c, path)).toEqual([rival]);
  expect(lightChanges(e, { walk: { who: c, to: at(8).point } })).toEqual({ lit: [rival], dim: [] });
  expect(e.hiddenFrom(rival, c)).toBe(true);
  drive(e.walk(c, path));
  expect(orbPosition(e.orbs[0]!)).toEqual(c.pos);
  expect(e.hiddenFrom(rival, c)).toBe(false);
  expect(preview(move, 18).dim).toEqual([c, rival]);
  act(e, c, move, at(18));
  expect(e.orbs[0]!.carrier).toBeUndefined();
  expect(e.isLit(c.pos)).toBe(false);
  expect(e.isLit(rival.pos)).toBe(false);
  expect(e.isLit(at(18).point)).toBe(true);
});

test('Sustain can attach to a friend while restrained, without a manipulate check', () => {
  const { c, e, action } = room();
  const friend = hero('maren');
  friend.pos = at(7).point;
  e.creatures.push(friend);
  act(e, c, cast, at(10));
  c.turn = freshTurn(3);
  drive(e.afflict(c, 'restrained', 1, friend));
  expect(action(cast).blocked).toBe('Restrained');
  expect(action(move)).toMatchObject({ blocked: null, provokes: false, grabCheck: false });
  expect(act(e, c, move, at(7)).events[0]).toEqual({ t: 'move-light', id: c.id, slot: 1, carrier: friend.id, to: friend.pos });
  expect(e.orbs[0]!.carrier).toBe(friend);
  expect(actionsFor(e, friend).some(a => a.id === move)).toBe(false);
});

test.each([false, true])('Light uses 120 feet plus Reach, then moves 60 feet from the orb · Reach %s', reach => {
  const { e, c, action } = room();
  if (reach) c.turn.shape = 'reach';
  const end = reach ? 32 : 26;
  expect(action(cast).desc).toContain((end - 2) * 5 + ' feet');
  for (const x of [-1, 0.5, NaN, end + 1, 40]) act(e, c, cast, at(x));
  expect(aimed(e, c, action(cast), { creatures: [c.id] })).toBe(false);
  expect(e.orbs).toEqual([]);
  expect(c.turn.actions).toBe(3);
  act(e, c, cast, at(end));
  expect(c.turn.shape).toBeUndefined();
  act(e, c, move, at(end - 13));
  expect(orbPosition(e.orbs[0]!)).toEqual(at(end).point);
  act(e, c, move, at(end - 12));
  expect(orbPosition(e.orbs[0]!)).toEqual(at(end - 12).point);
  expect(c.turn.actions).toBe(0);
});

test.each([[6, 20], [7, 60]])('at level %i a wall clips casting, movement and the %i-foot pool', (level, radius) => {
  const { e, c, preview, action } = room();
  c.level = level;
  const wall = 14;
  e.grid.at(at(wall).point)!.sight = true;
  expect(action(cast).desc).toContain(radius + '-foot');
  act(e, c, cast, at(wall));
  act(e, c, cast, at(wall + 1));
  const { cells } = preview(cast, 12);
  expect(cells).not.toContainEqual(at(wall + 1).point);
  act(e, c, cast, at(12));
  act(e, c, move, at(wall + 1));
  expect(c.turn.actions).toBe(1);
  expect(e.isLit(at(wall + 1).point)).toBe(false);
  expect(e.isLit(at(12, 8 + radius / 5).point)).toBe(true);
  expect(e.isLit(at(12, 9 + radius / 5).point)).toBe(false);
  for (const p of cells) expect(e.isLit(p)).toBe(true);
});

test('the fifth Light replaces the chosen orb and other light sources remain in forecasts', () => {
  const { c, rival, e, preview, action } = room();
  for (const x of [9, 11, 19, 24]) {
    c.turn = freshTurn(3);
    act(e, c, cast, at(x));
  }
  c.turn = freshTurn(3);
  expect(action(cast)).toBeUndefined();
  const replace = cast + ':replace:2';
  expect(preview(replace, 2).dim).toEqual([]);
  expect(preview(replace, 2).lit).toEqual([c]);
  act(e, c, replace, at(2));
  expect(e.orbs.map(o => [o.slot, orbPosition(o).x])).toEqual([[1, 9], [3, 19], [4, 24], [2, 2]]);
  expect(preview(move, 9).dim).toEqual([rival]);
  e.lighting.lamps.push(rival.pos);
  expect(preview(move, 9).dim).toEqual([]);
  act(e, c, move, at(9));
  expect(action(move)).toBeUndefined();
  expect(action(cast).aim).toMatchObject({ slot: 1 });
});

test('an interrupted replacement leaves both casters’ orbs in place, and either can still move their own', () => {
  const { e, c, rival, action } = room(d20(4));
  const friend = hero('ilyrene');
  friend.caster!.cantrips.push('light');
  friend.pos = at(7).point;
  friend.turn = freshTurn(3);
  e.creatures.push(friend);
  act(e, friend, cast, at(7));
  for (const x of [7, 11, 19, 24]) {
    c.turn = freshTurn(3);
    act(e, c, cast, at(x));
  }
  expect(e.orbs).toHaveLength(5);
  c.turn = freshTurn(3);
  drive(e.afflict(c, 'grabbed', 1, rival));
  const replace = cast + ':replace:3';
  expect(action(replace)).toMatchObject({ grabCheck: true, provokes: true });
  const { events } = act(e, c, replace, at(2));
  expect(events.some(ev => ev.t === 'cast')).toBe(false);
  expect(e.orbs.map(o => orbPosition(o).x)).toEqual([7, 7, 11, 19, 24]);
  act(e, c, move, at(4));
  act(e, friend, move, at(13));
  expect(e.orbs.filter(o => o.slot === 1).map(o => [o.owner, orbPosition(o).x])).toEqual([[c.id, 4], [friend.id, 13]]);
});

test.each([true, false])('a saved Light reproduces the original targeting and undo · modern %s', modern => {
  const rng = new SeededRng(1), build = randomBuild('test', () => rng.next(), { cls: 'cleric', ancestry: 'human' });
  const { lightOrbs, ...old } = FIGHT_RULES;
  const t = new Timeline({
    ...old, ...(modern && { lightOrbs }), scene: 'metro', time: 'night', twist: 'dark', challenge: 'easy', seed: 3,
    party: [{ build, at: { x: 9, y: 6 } }], foes: [{ id: 'cultist', at: { x: 9, y: 4 } }],
  });
  while ('event' in t.step) t.proceed();
  const target = modern ? at(9, 6) : { creatures: [build.id] };
  expect(t.canAnswer({ action: cast, target })).toBe(true);
  t.answer({ action: cast, target });
  while ('event' in t.step) t.proceed();
  const saved = Timeline.resume(structuredClone(t.save()));
  expect(saved.e.isLit(at(9, 6).point)).toBe(true);
  expect(saved.e.orbs.length).toBe(Number(modern));
  expect(saved.canAnswer({ action: move, target: at(9, 4) })).toBe(modern);
  expect(saved.save()).toEqual(t.save());
  saved.replay(undefined, 0, true);
  expect(saved.e.isLit(at(9, 6).point)).toBe(false);
});
