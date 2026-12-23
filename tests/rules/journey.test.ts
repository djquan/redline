import { describe, expect, test } from 'vitest';
import { SeededRng } from '../../src/rules/core';
import { key } from '../../src/rules/grid';
import { SCENES, buildGrid, seat } from '../../src/world/scenes';
import { Encounter } from '../../src/rules/encounter';
import { sortie } from '../../src/rules/actions';
import { act, arena, foe, hero } from './harness';

describe('walking up to a foe and striking', () => {
  test('promises the same odds the Strike has on arrival, and leaves one action for it', () => {
    const m = hero('maren'), w = foe('zombie-shambler'), e = arena([[m, 2, 5], [w, 8, 5]]), s = sortie(e, m, w)!;
    expect(s.legs.length).toBeLessThan(3);
    expect(m.pos).toEqual({ x: 2, y: 5 });
    for (const leg of s.legs) act(e, m, 'stride', { point: leg.path.at(-1)! });
    expect(m.turn.actions).toBeGreaterThan(0);
    expect(s.strike.preview!(w).odds).toEqual(s.preview.odds);
  });
  test('counts the flank it walks into', () => {
    const m = hero('maren'), b = hero('brannoch'), w = foe('zombie-shambler'), e = arena([[m, 3, 5], [b, 7, 5], [w, 6, 5]]);
    expect(sortie(e, m, w)!.preview.notes.join()).toContain('flanked');
  });
  test('isn’t offered with one action, from too far, or while already in reach', () => {
    const m = hero('maren'), w = foe('wolf'), e = arena([[m, 1, 1], [w, 18, 18]]);
    expect(sortie(e, m, w)).toBeNull();
    w.pos = { x: 5, y: 1 };
    expect(sortie(e, m, w)).not.toBeNull();
    m.turn.actions = 1;
    expect(sortie(e, m, w)).toBeNull();
    m.turn.actions = 3; w.pos = { x: 2, y: 1 };
    expect(sortie(e, m, w)).toBeNull();
  });
});

describe('walking near a wet floor', () => {
  test('goes around when that’s no longer, and says so when it can’t', () => {
    for (const wet of [{ x: 4, y: 5 }, { x: 4, y: 6 }]) {
      const m = hero('maren'), e = arena([[m, 2, 5], [foe('wolf'), 15, 15]]);
      e.slicken([wet], 15, 'water');
      const across = e.walks(m, 25).get('6,6')!, onto = e.walks(m, 25).get(key(wet))!;
      expect(across.cost).toBe(20);
      expect(e.slippery(across.path)).toBe(false);
      expect(e.slippery(onto.path)).toBe(true);
    }
  });
});

describe('walks longer than one Stride', () => {
  test('a square within one Stride is a single leg', () => {
    const m = hero('maren'), e = arena([[m, 5, 5], [foe('wolf'), 15, 15]]);
    expect(e.journey(m, { x: 8, y: 5 }, 3)).toHaveLength(1);
  });
  test('far squares split, and too far is refused', () => {
    const m = hero('maren'), e = arena([[m, 1, 1], [foe('wolf'), 15, 18]]);
    expect(e.journey(m, { x: 9, y: 1 }, 3)).toHaveLength(2);
    expect(e.journey(m, { x: 9, y: 1 }, 1)).toBeNull();
    expect(e.journey(m, { x: 19, y: 1 }, 3)).toBeNull();
    expect(e.journey(m, m.pos, 3)).toBeNull();
  });
  test('a leg never ends on a friend', () => {
    const m = hero('maren'), p = hero('pip'), e = arena([[m, 1, 1], [p, 6, 1], [foe('wolf'), 15, 18]]);
    for (const leg of e.journey(m, { x: 10, y: 1 }, 3)!) expect(key(leg.path.at(-1)!)).not.toBe(key(p.pos));
  });

  /** The hover text promises a number of actions, so walking it for real has to cost exactly that. */
  test.each(Object.keys(SCENES))('what the preview promises in %s is what the walk costs', (id) => {
    const s = SCENES[id]!, probe = hero('maren'), e = new Encounter(buildGrid(s), [probe], new SeededRng(1));
    const home = seat(s, 'party', [1], () => 0.3)[0]!;
    probe.pos = home;
    const goals = [...e.walks(probe, e.speed(probe) * 3).values()].map((w) => w.path.at(-1)!).filter((p) => key(p) !== key(home)).filter((_, i) => i % 5 === 0);
    let long = 0;
    for (const goal of goals) {
      const m = hero('maren'), run = arena([[m, home.x, home.y]]), world = new Encounter(buildGrid(s), run.creatures, new SeededRng(1));
      const plan = world.journey(m, goal, 3);
      if (!plan) continue;
      if (plan.length > 1) long++;
      for (const leg of plan) act(world, m, 'stride', { point: leg.path.at(-1)! });
      expect(m.pos).toEqual(goal);
      expect(3 - m.turn.actions).toBe(plan.length);
    }
    expect(long).toBeGreaterThan(5);
  });
});
