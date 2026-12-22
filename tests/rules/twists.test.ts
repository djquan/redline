import { expect, test } from 'vitest';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import type { Creature } from '../../src/rules/creature';
import { key } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { drive } from './harness';
import { SCENES, buildGrid } from '../../src/world/scenes';

const seeds = Array.from({ length: 20 }, (_, i) => i * 31 + 1), human = PREMADES.find((b) => b.ancestry === 'human')!;
const plan = (seed: number, twist?: FightPlan['twist'], late = false): FightPlan => ({
  scene: 'georgetown', time: 'day', seed, party: [{ build: human, at: { x: 3, y: 6 } }],
  foes: [{ id: 'wolf', at: { x: 12, y: 6 } }, { id: 'giant-rat', at: { x: 12, y: 8 }, ...(late ? { round: 2 } : {}) }], ...(twist ? { twist } : {}),
});

test('a wet floor lies between the sides, never under anyone or in a wall, and is the same every time', () => {
  const dry = buildGrid(SCENES.georgetown!);
  for (const seed of seeds) {
    const { e } = new Timeline(plan(seed, 'wet')), cells = e.grease.flatMap((g) => [...g.cells]);
    expect(cells.length).toBeGreaterThan(4);
    for (const c of e.creatures) expect(cells).not.toContain(key(c.pos));
    for (const k of cells) { const [x, y] = k.split(',').map(Number); expect(dry.open({ x: x!, y: y! })).toBe(true); }
    expect(new Timeline(plan(seed, 'wet')).e.grease).toEqual(e.grease);
  }
});

test('live wires lie clear of everyone, never close off the way, and hurt whoever is pushed onto one', () => {
  let landed = 0;
  for (const seed of seeds) {
    const { e } = new Timeline(plan(seed, 'live', true)), me = e.get(human.id), wolf = e.get('foe-0');
    expect(e.wires.length).toBeGreaterThan(1);
    expect(new Timeline(plan(seed, 'live', true)).e.wires).toEqual(e.wires);
    for (const w of e.wires) for (const c of [...e.creatures, ...e.late.map((x) => x.c)]) expect(Math.max(Math.abs(w.x - c.pos.x), Math.abs(w.y - c.pos.y))).toBeGreaterThan(1);
    const count = (x: Timeline['e']) => x.walks(x.get(human.id), 600).size;
    expect(count(e)).toBe(count(new Timeline(plan(seed, undefined, true)).e) - e.wires.length);
    const w = e.wires[0]!; wolf.pos = { x: w.x, y: w.y - 1 };
    expect(e.shoved({ ...me, pos: { x: w.x, y: w.y - 2 } }, wolf, 5).hazard?.type).toBe('electricity');
    const hp = wolf.hp; drive(e.push({ ...me, pos: { x: w.x, y: w.y - 2 } }, wolf, 5));
    if (wolf.hp < hp) landed++;
  }
  expect(landed).toBeGreaterThan(5);
});

test('a busker cheers on both sides, late arrivals included', () => {
  const tune = (c: Creature) => c.effects.some((x) => x.id === 'busker'), { e } = new Timeline(plan(3, 'busker', true));
  expect([...e.creatures, ...e.late.map((x) => x.c)].map(tune)).toEqual([true, true, true]);
  expect(new Timeline(plan(3)).e.creatures.some(tune)).toBe(false);
});

test('the busker stands clear of everyone and never closes off the way', () => {
  for (const seed of seeds) {
    const { e } = new Timeline(plan(seed, 'busker', true)), at = e.pitch!, count = (x: Timeline['e']) => x.walks(x.get(human.id), 600).size;
    for (const c of [...e.creatures, ...e.late.map((x) => x.c)]) expect(Math.max(Math.abs(at.x - c.pos.x), Math.abs(at.y - c.pos.y))).toBeGreaterThan(1);
    expect(count(e)).toBe(count(new Timeline(plan(seed, undefined, true)).e) - 1);
  }
});

test('with the lights out, a human misses more and a wolf doesn’t mind', () => {
  const check = (twist: FightPlan['twist'], from: string, to: string) => { const { e } = new Timeline(plan(3, twist)); return e.flatDc(e.get(from), e.get(to)); };
  expect([check(undefined, human.id, 'foe-0'), check('dark', human.id, 'foe-0'), check('dark', 'foe-0', human.id)]).toEqual([0, 5, 0]);
});
