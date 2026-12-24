import { describe, expect, test } from 'vitest';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import type { Creature } from '../../src/rules/creature';
import { key } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';
import { actionsFor, runCommand } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import type { GameEvent } from '../../src/rules/encounter';
import { SCENES, buildGrid } from '../../src/world/scenes';

const seeds = Array.from({ length: 20 }, (_, i) => i * 31 + 1), human = PREMADES.find((b) => b.ancestry === 'human')!;
const plan = (seed: number, twist?: FightPlan['twist'], late = false): FightPlan => ({
  scene: 'georgetown', time: 'day', seed, party: [{ build: human, at: { x: 3, y: 6 } }],
  foes: [{ id: 'wolf', at: { x: 12, y: 6 } }, { id: 'giant-rat', at: { x: 12, y: 8 }, ...(late ? { round: 2 } : {}) }], ...(twist ? { twist } : {}),
});

test('a wet floor lies between the sides, never under anyone or in a wall, and is the same every time', () => {
  const dry = buildGrid(SCENES.georgetown!);
  for (const seed of seeds) {
    const { e } = new Timeline(plan(seed, 'wet')), cells = e.spills.flatMap((g) => [...g.cells]);
    expect(cells.length).toBeGreaterThan(4);
    for (const c of e.creatures) expect(cells).not.toContain(key(c.pos));
    for (const k of cells) { const [x, y] = k.split(',').map(Number); expect(dry.open({ x: x!, y: y! })).toBe(true); }
    expect(new Timeline(plan(seed, 'wet')).e.spills).toEqual(e.spills);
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

describe('what’s on the floor', () => {
  const oil = (x: number, y: number) => [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }];
  const burnt = (events: GameEvent[]) => events.flatMap((ev) => (ev.t === 'hurt' && ev.type === 'fire' ? [ev.id] : []));

  test('a spark lights the oil under somebody, everyone else in it, and any oil touching it', () => {
    const m = hero('maren'), a = foe('wolf', 0), b = foe('wolf', 1), far = foe('wolf', 2), e = arena([[m, 1, 1], [a, 5, 5], [b, 8, 6], [far, 14, 14]]);
    e.slicken(oil(5, 5), 15, 'oil'); e.slicken(oil(7, 5), 15, 'oil'); e.slicken(oil(14, 14), 15, 'oil');
    expect(e.stirs(a, 'fire').caught).toEqual([a, b]);
    const { events } = drive(e.harm(a, [{ amount: 1, type: 'fire' }], m));
    expect(burnt(events)).toEqual([a.id, a.id, b.id]);
    expect([e.burning(a), e.burning(b), e.burning(far)]).toEqual([true, true, false]);
  });

  test('lighting a second patch does not burn someone in the first again', () => {
    const maren = hero('maren'), enemy = foe('wolf'), e = arena([[maren, 3, 4], [enemy, 10, 6]]);
    e.slicken(oil(3, 4), 15, 'oil'); e.slicken(oil(10, 6), 15, 'oil');
    expect(burnt(drive(e.ignite([maren.pos])).events)).toEqual([maren.id]);
    const before = maren.hp;
    expect(burnt(drive(e.ignite([enemy.pos])).events)).toEqual([enemy.id]);
    expect(maren.hp).toBe(before);
    expect(e.burning(maren)).toBe(true);
  });

  test('a hero with no fire spells can light a connected spill but cannot light it twice or reach across the room', () => {
    const m = hero('maren'), enemy = foe('wolf'), pip = hero('pip'), e = arena([[m, 2, 5], [enemy, 6, 6], [pip, 8, 6]]);
    e.slicken(oil(5, 5), 15, 'oil'); e.slicken(oil(7, 5), 15, 'oil');
    e.slicken(oil(12, 5), 15, 'oil'); e.slicken(oil(3, 4), 15, 'water');
    const before = m.turn.actions;
    for (const point of [{ x: 12, y: 5 }, { x: 3, y: 4 }, { x: 2, y: 2 }]) drive(runCommand(e, m, { action: 'match', target: { point } }));
    expect(m.turn.actions).toBe(before);
    const point = { x: 5, y: 5 };
    const fire = drive(runCommand(e, m, { action: 'match', target: { point } }));
    expect(burnt(fire.events)).toEqual([enemy.id, pip.id]);
    drive(runCommand(e, m, { action: 'match', target: { point } }));
    expect(m.turn.actions).toBe(before - 1);
    expect(e.burning(enemy, { x: 12, y: 5 })).toBe(false);
  });

  test('burning oil hurts whoever walks in, once, and is no longer slippery', () => {
    const m = hero('maren'), w = foe('wolf'), e = arena([[m, 2, 5], [w, 15, 15]]);
    e.slicken(oil(4, 5), 15, 'oil'); drive(e.ignite([{ x: 4, y: 5 }]));
    const path = [2, 3, 4, 5, 6].map((x) => ({ x, y: 5 }));
    expect(e.slippery(path)).toBe(false);
    expect(burnt(drive(e.walk(m, path)).events)).toEqual([m.id]);
    expect(m.pos).toEqual({ x: 6, y: 5 });
  });

  test('water carries half the lightning to everyone else standing in it nearby, and doesn’t burn', () => {
    const m = hero('maren'), a = foe('wolf', 0), wet = foe('wolf', 1), dry = foe('wolf', 2), far = foe('wolf', 3), e = arena([[m, 1, 1], [a, 5, 5], [wet, 7, 5], [dry, 5, 7], [far, 15, 5]]);
    e.slicken(oil(5, 5), 15, 'water'); e.slicken(oil(7, 5), 15, 'water'); e.slicken(oil(15, 5), 15, 'water');
    const { events } = drive(e.harm(a, [{ amount: 9, type: 'electricity' }], m));
    expect(events.flatMap((ev) => (ev.t === 'hurt' ? [[ev.id, ev.amount]] : []))).toEqual([[a.id, 9], [wet.id, 4]]);
    drive(e.harm(a, [{ amount: 1, type: 'fire' }], m));
    expect(e.burning(a)).toBe(false);
  });

  test('a fire spell across empty oil lights it, and nobody sensible stops there', () => {
    const ily = hero('ilyrene'), w = foe('wolf'), e = arena([[ily, 5, 5], [w, 9, 5]]);
    e.slicken(oil(7, 5), 15, 'oil');
    const breath = actionsFor(e, ily).find((a) => a.spell === 'breathe-fire')!;
    act(e, ily, breath.id, { point: { x: 8, y: 5 } });
    expect(e.burning(w, { x: 8, y: 5 })).toBe(true);
    w.pos = { x: 8, y: 5 }; w.turn.actions = 1; e.active = w;
    const next = decide(e, w);
    expect(next.action).toBe('stride');
    expect(e.burning(w, next.target!.point!)).toBe(false);
  });

  test('oil burns out after two rounds of a real fight', () => {
    const t = new Timeline(plan(4, 'oil')), seen = new Set<number>();
    drive(t.e.ignite(t.e.spills.map((s) => { const [x, y] = [...s.cells][0]!.split(',').map(Number); return { x: x!, y: y! }; })));
    expect(t.e.spills.every((s) => s.until)).toBe(true);
    while (!('winner' in t.step) && t.e.round < 4) { if (t.e.spills.length) seen.add(t.e.round); if ('event' in t.step) t.proceed(); else t.answer(t.step.ask.kind === 'turn' ? { action: 'end' } : false); }
    expect(t.e.spills).toEqual([]);
    expect(Math.max(...seen)).toBeLessThan(3);
  });
});

test('burn estimates account for resistance, weakness and immunity without rolling the dice', () => {
  const s = foe('skeletal-champion'), wolf = foe('wolf', 1), e = arena([[hero('pip'), 5, 6], [s, 7, 6], [wolf, 7, 7]]);
  expect(e.burnRange(s)).toEqual([0, 1]);
  expect(e.burnRange(wolf)).toEqual([1, 6]);
  wolf.weak = { fire: 3 };
  expect(e.burnRange(wolf)).toEqual([4, 9]);
  wolf.immune = ['fire'];
  expect(e.burnRange(wolf)).toEqual([0, 0]);
});

test('an automated hero uses a clean fuse but never chooses to burn a friend with a match', () => {
  const m = hero('maren'), pip = hero('pip'), w = foe('wolf'), e = arena([[m, 2, 8], [pip, 3, 7], [w, 10, 8]]);
  e.slicken(Array.from({ length: 6 }, (_, i) => ({ x: i + 5, y: 8 })), 15, 'oil');
  expect(decide(e, m)).toEqual({ action: 'match', target: { point: { x: 5, y: 8 } } });
  pip.pos = { x: 6, y: 8 };
  expect(decide(e, m).action).not.toBe('match');
});
