import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { key, reachable } from '../../src/rules/grid';
import { SeededRng } from '../../src/rules/core';
import { PROPS, type Placed, type PropDef, footprintOf, propDef } from '../../src/world/props';
import { SCENES, buildGrid, seat, spawnPoints } from '../../src/world/scenes';

test('every prop model exists on disk', () => {
  for (const p of Object.values(PROPS) as PropDef[]) if (p.model) expect(existsSync(`public/models/${p.model}.glb`), p.model).toBe(true);
});

describe.each(Object.values(SCENES).map((s) => [s.name, s] as const))('%s', (_, s) => {
  test('map rows line up', () => { for (const row of s.map) expect(row).toHaveLength(s.map[0]!.length); });
  test('props fit and don’t overlap', () => {
    buildGrid(s);
    const taken = new Map<string, Placed>();
    for (const p of s.props) {
      if (propDef(p.prop).kind === 'deco') continue;
      const [w, h] = footprintOf(p);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = key({ x: p.x + x, y: p.y + y }); expect(taken.get(k)?.prop, `${p.prop} at ${k}`).toBeUndefined(); taken.set(k, p); }
    }
  });
  test('there is room for four heroes and ten foes', () => { expect(spawnPoints(s, 'party').length).toBeGreaterThanOrEqual(8); expect(spawnPoints(s, 'foes').length).toBeGreaterThanOrEqual(8); });
  test.each([1, 2])('a body %i squares wide can cross the map', (space) => {
    const [from] = seat(s, 'foes', [space], () => 0.5);
    const walks = reachable({ grid: buildGrid(s), from: from!, space, budget: 2000, occupancy: () => 'free' });
    const party = spawnPoints(s, 'party');
    expect(party.filter((p) => walks.has(key(p))).length).toBeGreaterThan(party.length / 2);
  });
  test('the two sides start about a stride and a half apart', () => {
    const rng = new SeededRng(11), gaps = Array.from({ length: 80 }, () => {
      const party = seat(s, 'party', [1, 1, 1, 1], () => rng.next()), foes = seat(s, 'foes', [1, 1, 1, 1], () => rng.next(), party);
      return Math.min(...party.flatMap((p) => foes.map((f) => Math.max(Math.abs(p.x - f.x), Math.abs(p.y - f.y)))));
    });
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4); expect(gaps.reduce((a, b) => a + b) / gaps.length).toBeLessThan(8.5);
  });
  test('seating never stacks bodies', () => {
    const rng = new SeededRng(3);
    for (let i = 0; i < 40; i++) {
      const spots = seat(s, 'foes', [1, 2, 1, 1, 2, 1, 1, 1, 1, 1], () => rng.next()), g = buildGrid(s), used = new Set<string>();
      spots.forEach((p, n) => { const size = n === 1 || n === 4 ? 2 : 1; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const q = { x: p.x + x, y: p.y + y }; expect(g.open(q)).toBe(true); expect(used.has(key(q))).toBe(false); used.add(key(q)); } });
    }
  });
});

test('each actor keeps their mark even if a neighbor has to move, without rerolling the opposition', () => {
  const court = SCENES.tidecourt!, dice = new SeededRng(41), same = new SeededRng(41);
  const assigned = [{ x: 11, y: 6 }, { x: 14, y: 4 }, { x: 11, y: 7 }];
  expect(seat(court, 'foes', [1, 1, 1], () => dice.next(), [], { assigned })).toEqual(assigned);
  seat(court, 'foes', [1, 1, 1], () => same.next());
  expect(dice.next()).toBe(same.next());
  const next = seat(court, 'foes', [1, 1, 1], () => dice.next(), [assigned[0]!], { assigned });
  expect(next.slice(1)).toEqual(assigned.slice(1));
  expect(assigned).not.toContainEqual(next[0]);
  const around = seat(court, 'foes', [1, 1, 1], () => dice.next(), [], { assigned: [assigned[0], undefined, undefined] });
  expect(around).toEqual([assigned[0], { x: 11, y: 7 }, { x: 10, y: 7 }]);
});
