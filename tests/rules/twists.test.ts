import { expect, test } from 'vitest';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import type { Creature } from '../../src/rules/creature';
import { key } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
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

test('a busker cheers on both sides, late arrivals included', () => {
  const tune = (c: Creature) => c.effects.some((x) => x.id === 'busker'), { e } = new Timeline(plan(3, 'busker', true));
  expect([...e.creatures, ...e.late.map((x) => x.c)].map(tune)).toEqual([true, true, true]);
  expect(new Timeline(plan(3)).e.creatures.some(tune)).toBe(false);
});

test('with the lights out, a human misses more and a wolf doesn’t mind', () => {
  const check = (twist: FightPlan['twist'], from: string, to: string) => { const { e } = new Timeline(plan(3, twist)); return e.flatDc(e.get(from), e.get(to)); };
  expect([check(undefined, human.id, 'foe-0'), check('dark', human.id, 'foe-0'), check('dark', 'foe-0', human.id)]).toEqual([0, 5, 0]);
});
