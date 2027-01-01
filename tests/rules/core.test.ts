import { describe, expect, test } from 'vitest';
import { SeededRng, degreeOf, parseDice, rollDice, stack } from '../../src/rules/core';
import { Grid, burst, cone, distance, key, opposite, reachable } from '../../src/rules/grid';
import { budgetFor, MONSTERS, rollEncounter, THREATS, threatOf, xpValue } from '../../src/rules/data/monsters';

describe('degrees of success', () => {
  test.each([
    [10, 15, 15, 2], [10, 14, 15, 1], [10, 25, 15, 3], [10, 5, 15, 0], [10, 6, 15, 1],
    [20, 14, 15, 2], [20, 15, 15, 3], [20, 4, 15, 1], [1, 15, 15, 1], [1, 25, 15, 2], [1, 14, 15, 0],
  ])('die %i, total %i against %i gives degree %i', (die, total, dc, want) => expect(degreeOf(die, total, dc)).toBe(want));
});

describe('bonuses', () => {
  const m = (type: 'status' | 'circumstance' | 'item' | 'untyped', value: number) => ({ stat: 'attack' as const, type, value, label: '' });
  test('same-type bonuses keep only the best', () => expect(stack([m('status', 1), m('status', 2)]).total).toBe(2));
  test('same-type penalties keep only the worst', () => expect(stack([m('status', -1), m('status', -2)]).total).toBe(-2));
  test('a bonus and a penalty of one type both apply', () => expect(stack([m('status', 1), m('status', -2)]).total).toBe(-1));
  test('different types add', () => expect(stack([m('status', 1), m('circumstance', 2), m('item', 1)]).total).toBe(4));
  test('untyped penalties all apply', () => expect(stack([m('untyped', -5), m('untyped', -2)]).total).toBe(-7));
});

describe('dice', () => {
  test('parses formulas', () => { expect(parseDice('2d6+3')).toEqual({ count: 2, faces: 6, bonus: 3 }); expect(parseDice('1d4-1').bonus).toBe(-1); expect(parseDice('4').bonus).toBe(4); });
  test('rejects nonsense', () => expect(() => parseDice('d6!')).toThrow());
  test('stays in range and hits both ends', () => {
    const rng = new SeededRng(7), seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(rollDice(rng, '2d4'));
    expect([Math.min(...seen), Math.max(...seen)]).toEqual([2, 8]);
  });
});

describe('distance and movement', () => {
  test('every second diagonal costs 10', () => expect([1, 2, 3, 4].map((n) => distance({ x: 0, y: 0 }, { x: n, y: n }))).toEqual([5, 15, 20, 30]));
  const walk = (g: Grid, budget: number, extra = {}) => reachable({ grid: g, from: { x: 5, y: 5 }, space: 1, budget, occupancy: () => 'free', ...extra });
  test('25 feet reaches five straight and three diagonal', () => {
    const w = walk(new Grid(20, 20), 25);
    expect(w.has('10,5')).toBe(true); expect(w.has('11,5')).toBe(false);
    expect(w.has('8,8')).toBe(true); expect(w.has('9,9')).toBe(false);
  });
  test('difficult terrain costs 5 more, unless ignored', () => {
    const g = new Grid(20, 20);
    for (const c of g.cells) c.difficult = 'rubble';
    expect(walk(g, 25).has('8,5')).toBe(false); expect(walk(g, 20).has('7,5')).toBe(true);
    expect(walk(g, 25, { ignore: new Set(['rubble']) }).has('10,5')).toBe(true);
  });
  test('walls block, and corners can’t be cut', () => {
    const g = new Grid(20, 20);
    g.at({ x: 6, y: 5 })!.blocked = true;
    const w = walk(g, 5);
    expect(w.has('6,5')).toBe(false); expect(w.has('6,6')).toBe(false); expect(w.has('5,6')).toBe(true);
  });
  test('you can pass a friend but not stop on one', () => {
    const past = reachable({ grid: new Grid(20, 20), from: { x: 5, y: 5 }, space: 1, budget: 25, occupancy: (p) => (key(p) === '6,5' ? 'pass' : 'free') });
    expect(past.has('6,5')).toBe(false); expect(past.get('7,5')!.cost).toBe(10);
  });
  test('large bodies need room', () => {
    const g = new Grid(10, 10);
    for (let y = 0; y < 10; y++) if (y !== 5) g.at({ x: 5, y })!.blocked = true;
    const big = reachable({ grid: g, from: { x: 2, y: 5 }, space: 2, budget: 60, occupancy: () => 'free' });
    expect(big.has('6,5')).toBe(false);
    expect(reachable({ grid: g, from: { x: 2, y: 5 }, space: 1, budget: 60, occupancy: () => 'free' }).has('6,5')).toBe(true);
  });
});

describe('sight, areas, and flanking', () => {
  test('walls block sight and low obstacles give cover', () => {
    const g = new Grid(10, 10);
    g.at({ x: 5, y: 5 })!.sight = true;
    g.at({ x: 5, y: 7 })!.cover = true;
    expect(g.sees({ x: 1, y: 5 }, { x: 9, y: 5 })).toBe(false); expect(g.sees({ x: 1, y: 6 }, { x: 9, y: 6 })).toBe(true);
    expect(g.coverBetween({ x: 1, y: 7 }, { x: 9, y: 7 })).toBe(true); expect(g.coverBetween({ x: 4, y: 7 }, { x: 9, y: 7 })).toBe(false);
  });
  test('a 5-foot burst is a 10-foot square', () => expect(burst({ x: 3, y: 3 }, 5)).toHaveLength(4));
  test('a 15-foot cone points where it’s aimed and never behind', () => {
    const east = cone({ x: 5, y: 5 }, { x: 9, y: 5 }, 15);
    expect(east.every((p) => p.x > 5)).toBe(true); expect(east.some((p) => p.x === 8 && p.y === 5)).toBe(true);
    const diagonal = cone({ x: 5, y: 5 }, { x: 9, y: 9 }, 15);
    expect(diagonal.every((p) => p.x >= 5 && p.y >= 5)).toBe(true);
  });
  test('flanking needs opposite sides or corners', () => {
    const at = { x: 5, y: 5 };
    expect(opposite({ x: 4, y: 5 }, { x: 6, y: 5 }, at, 1)).toBe(true); expect(opposite({ x: 4, y: 4 }, { x: 6, y: 6 }, at, 1)).toBe(true);
    expect(opposite({ x: 4, y: 5 }, { x: 5, y: 6 }, at, 1)).toBe(false); expect(opposite({ x: 4, y: 4 }, { x: 6, y: 5 }, at, 1)).toBe(false);
  });
});

describe('encounter budgets', () => {
  test('matches the published table for four heroes', () => expect([budgetFor('low', 4), budgetFor('moderate', 4), budgetFor('severe', 4), budgetFor('extreme', 4)]).toEqual([60, 80, 120, 160]));
  test('scales with party size', () => expect([budgetFor('moderate', 3), budgetFor('severe', 5)]).toEqual([60, 150]));
  test('prices creatures by level gap', () => expect([xpValue(-1, 1), xpValue(0, 1), xpValue(1, 1), xpValue(3, 1)]).toEqual([20, 30, 40, 80]));
  test('names the threat', () => { expect(threatOf(80, 4)).toBe('moderate'); expect(threatOf(81, 4)).toBe('severe'); expect(threatOf(999, 4)).toBe('beyond extreme'); });
  test('random encounters stay inside the budget', () => {
    const rng = new SeededRng(3);
    for (let i = 0; i < 300; i++) {
      const ids = rollEncounter(Object.values(MONSTERS), 'severe', 4, 1, () => rng.next());
      const xp = ids.reduce((s, id) => s + xpValue(MONSTERS[id]!.level, 1), 0);
      expect(ids.length).toBeGreaterThan(0); expect(xp).toBeLessThanOrEqual(120);
    }
  });
});

test('an extreme practice roll fields a ranged threat with a front line when both fit', () => {
  const rng = new SeededRng(71);
  for (const world of ['old', 'dc', 'rift']) {
    const pool = Object.values(MONSTERS).filter(m => world === 'rift' || m.world === world || m.world === 'both');
    for (let n = 0; n < 60; n++) {
      const ids = rollEncounter(pool, 'extreme', 4, 1, () => rng.next());
      const roles = ids.map(id => MONSTERS[id]!.role);
      expect(roles.some(role => role === 'archer' || role === 'caster'), ids.join(', ')).toBe(true);
      const front = MONSTERS[ids[1]!]!;
      expect(front.role).toBe('brute');
      expect(front.level).toBeGreaterThanOrEqual(1);
      expect(front.speed).toBeGreaterThanOrEqual(25);
      expect(front.feats).not.toContain('zombie-slow');
    }
  }
  const slow = [MONSTERS['archer-sentry']!, MONSTERS['zombie-shambler']!];
  expect(rollEncounter(slow, 'extreme', 4, 1, () => 0).slice(0, 2)).toEqual(['archer-sentry', 'zombie-shambler']);
  // Small pools still work even if they cannot fill both roles.
  expect(rollEncounter([MONSTERS.wolf!], 'extreme', 4, 1, () => rng.next())).toEqual(Array(4).fill('wolf'));
});

test.each([1, 2, 3, 4])('rolls only attainable encounter tiers for %i heroes in each world', (size) => {
  const rng = new SeededRng(61);
  for (const world of ['old', 'dc', 'rift']) {
    const pool = Object.values(MONSTERS).filter(m => world === 'rift' || m.world === world || m.world === 'both');
    for (const tier of THREATS) for (let n = 0; n < 30; n++) {
      const ids = rollEncounter(pool, tier, size, 1, () => rng.next());
      const tooCheap = size === 1 && (tier === 'trivial' || tier === 'low');
      const needsThirty = (size === 1 && tier === 'severe') || (size === 2 && tier === 'low');
      if (tooCheap || (world === 'dc' && needsThirty)) { expect(ids).toEqual([]); continue; }
      expect(ids.length).toBeGreaterThan(0);
      const xp = ids.reduce((sum, id) => sum + xpValue(MONSTERS[id]!.level, 1), 0);
      expect(threatOf(xp, size), JSON.stringify({ world, tier, ids, size, xp })).toBe(tier);
    }
  }
});
