import { expect, test } from 'vitest';
import { lessonFor } from '../../src/game/lessons';
import { won } from '../../src/game/outcome';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { freshTurn } from '../../src/rules/creature';
import { Encounter } from '../../src/rules/encounter';
import { Grid, distance, key, reachable } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { SCENES, seat } from '../../src/world/scenes';
import { act, autoplay, drive, foe, hero } from './harness';

function cable() {
  const a = hero('maren'), b = hero('pip'), rat = foe('giant-rat');
  a.pos = { x: 1, y: 2 }; b.pos = { x: 4, y: 2 }; rat.pos = { x: 40, y: 3 };
  a.turn = freshTurn(); b.turn = freshTurn();
  const e = new Encounter(new Grid(45, 6), [a, b, rat], new SeededRng(84), undefined,
    { goal: { kind: 'relay', sites: [{ x: 1, y: 1 }, { x: 8, y: 2 }] } });
  e.order = [a, b, rat];
  return { a, b, rat, e, relay: e.relay! };
}

test('a teammate takes over at arm’s length and plugs in with a foe still standing', () => {
  const { e, a, b, rat, relay } = cable();
  const start = e.speed(a);
  const plug = () => actionsFor(e, a).find(a => a.id === 'plug-in');
  expect(plug()).toBeUndefined();
  expect(lessonFor(e, a, [])).toBe('relay');
  act(e, a, 'take-cable');
  expect(a.turn.actions).toBe(2);
  expect(e.speed(a)).toBe(start - 10);
  expect(plug()?.blocked).toContain('socket');
  expect(actionsFor(e, b).find(a => a.id === 'take-cable')?.blocked).toContain(a.name);
  act(e, a, 'stride', { point: { x: 3, y: 2 } });
  expect(relay.plug).toEqual({ x: 3, y: 2 });
  act(e, b, 'take-cable');
  expect(e.speed(a)).toBe(start);
  expect(relay.holder).toBe(b);
  act(e, b, 'stride', { point: { x: 7, y: 2 } });
  expect(e.winner).toBeFalsy();
  expect(lessonFor(e, b, ['relay'])).toBeNull();
  act(e, b, 'plug-in');
  expect(e.winner).toBe('party');
  expect(won(e)).toContain('line is live');
  expect(relay.plug).toEqual(relay.socket);
  expect(rat.hp).toBe(rat.maxHp);
});

test('injury drops the plug on the actual square, even if the carrier is later revived', () => {
  const { e, a, b, rat, relay } = cable();
  act(e, a, 'take-cable');
  act(e, a, 'stride', { point: { x: 3, y: 2 } });
  drive(e.harm(a, [{ amount: a.hp + 1, type: 'fire' }], rat), () => false);
  expect(a.hp).toBe(0);
  expect(relay.holder).toBeUndefined();
  drive(e.heal(a, 4, 'Bandage', b));
  a.pos = { x: 1, y: 2 };
  expect(relay.plug).toEqual({ x: 3, y: 2 });
  act(e, b, 'take-cable');
  expect(relay.holder).toBe(b);
});

test('no handoffs through walls, to guests, monsters or sleeping heroes', () => {
  const { e, a, b, rat, relay } = cable();
  act(e, a, 'take-cable');
  b.pos = { x: 2, y: 2 };
  b.guest = true;
  for (const c of [b, rat]) expect(actionsFor(e, c).some(a => a.id === 'take-cable')).toBe(false);
  b.guest = false;
  b.effects.push({ id: 'sleep', name: 'Sleep', source: rat.id, condition: { id: 'unconscious', value: 1 } });
  expect(relay.action(e, b).blocked).toBeTruthy();
  b.effects = [];
  b.pos = { x: 2, y: 3 };
  for (const p of [{ x: 2, y: 2 }, { x: 1, y: 3 }]) {
    e.grid.at(p)!.sight = true;
    e.grid.at(p)!.blocked = true;
  }
  expect(relay.action(e, b).blocked).toBeTruthy();
});

test('a lone runner can cross without engaging or clear the way instead', () => {
  for (const clear of [false, true]) {
    const { e, rat, b, relay } = cable();
    b.hp = 0; b.dead = true;
    if (clear) { rat.hp = 0; rat.dead = true; }
    expect(drive(e.run(), autoplay(e)).result).toBe('party');
    expect(relay.connected).toBe(!clear);
    if (!clear) expect(rat.hp).toBe(rat.maxHp);
  }
});

test('practice lays two distinct reachable ends without using the combat dice on every map', () => {
  for (const s of Object.values(SCENES)) {
    const rng = new SeededRng(89);
    const party = seat(s, 'party', [1, 1, 1, 1], () => rng.next());
    const [at] = seat(s, 'foes', [2], () => rng.next(), party);
    const t = new Timeline({ scene: s.id, time: s.times[0]!, seed: 814, party: party.map((at, i) => ({ build: PREMADES[i]!, at })), foes: [{ id: 'giant-rat', at: at! }], goal: { kind: 'relay' } });
    const { grid, relay } = t.e;
    expect(relay, s.id).toBeDefined();
    const { source, socket } = relay!;
    expect(distance(source, socket), s.id).toBeGreaterThanOrEqual(25);
    const range = reachable({ grid, from: party[0]!, space: 1, budget: 2000, occupancy: () => 'free' });
    for (const p of [source, socket]) {
      expect(range.has(key(p)), s.id).toBe(true);
      expect(t.e.occupant(p)).toBeUndefined();
      expect(grid.at(p)?.hazard).toBeUndefined();
    }
    expect(Timeline.resume(structuredClone(t.save())).e.relay).toEqual(relay);
    expect(new Timeline({ ...t.plan, goal: { kind: 'slay' } }).mark).toEqual(t.mark);
  }
});

test('replaying a fight keeps the plug with its runner, including an undo and a second resume', () => {
  const shape = (t: Timeline) => {
    while ('event' in t.step) t.proceed();
    const { holder, plug, connected } = t.e.relay!;
    return { carrier: holder?.id, plug: { ...plug }, connected, mark: t.mark, step: t.step };
  };
  const t = new Timeline({
    scene: 'lock', time: 'night', seed: 41, party: [{ build: PREMADES[0]!, at: { x: 4, y: 6 } }],
    foes: [{ id: 'giant-rat', at: { x: 21, y: 12 } }],
    goal: { kind: 'relay', sites: [{ x: 4, y: 5 }, { x: 10, y: 6 }] },
  });
  const before = shape(t);
  expect(t.canAnswer({ action: 'take-cable' })).toBe(true);
  t.answer({ action: 'take-cable' });
  const taken = shape(t);
  expect(taken.carrier).toBe(PREMADES[0]!.id);
  expect(t.canAnswer({ action: 'plug-in' })).toBe(false);
  const next = Timeline.resume(structuredClone(t.save()));
  expect(shape(next)).toEqual(taken);
  const stride = { action: 'stride', target: { point: { x: 6, y: 6 } } };
  expect(next.canAnswer(stride)).toBe(true);
  next.answer(stride);
  const moved = shape(next);
  expect(moved.plug).toEqual(stride.target.point);
  expect(shape(Timeline.resume(structuredClone(next.save())))).toEqual(moved);
  next.replay(undefined, 1, true);
  expect(shape(next)).toEqual(taken);
  next.replay(undefined, 0, true);
  expect(shape(next)).toEqual(before);
});

test('a wire eel can strip the plug only on a damaging critical hit', () => {
  for (const [amount, crit] of [[0, true], [1, false], [1, true]] as const) {
    const { e, relay, a } = cable();
    act(e, a, 'take-cable');
    const eel = foe('wire-eel', 2);
    eel.pos = { x: 2, y: 2 };
    e.creatures.push(eel);
    drive(e.land(eel, eel.attacks[0]!, a, [{ amount, type: 'piercing' }], crit));
    expect(relay.holder === a).toBe(!crit || amount === 0);
    expect(a.effects.some(f => f.condition?.id === 'off-guard')).toBe(!crit && amount > 0);
    if (crit && amount) {
      expect(relay.plug).toEqual(a.pos);
      act(e, a, 'take-cable');
      expect(relay.holder).toBe(a);
    }
  }
});

test('the cable preview budgets for the slow carrier and never takes a cable out of a friend’s hands', () => {
  const { a, b, relay, e } = cable();
  expect(relay.route(e, a)).toMatchObject({ legs: [], cost: 1, use: 'take-cable', end: 'plug' });
  const reach = relay.route(e, b)!;
  expect(reach).toMatchObject({ cost: 2, use: 'take-cable', end: 'plug' });
  expect(reach.legs).toHaveLength(1);
  expect(relay.holder).toBeUndefined();
  act(e, a, 'take-cable');
  expect(relay.route(e, b)).toBeUndefined();
  const limited = relay.route(e, a)!;
  expect(limited.end).toBe('socket');
  expect(limited.use).toBeUndefined();
  expect(limited.cost).toBe(2);
  expect(limited.legs.every(leg => leg.cost <= e.speed(a))).toBe(true);
  expect(a.pos).toEqual({ x: 1, y: 2 });
  expect(e.winner).toBeUndefined();
});

test('a runner can confirm the entire walk and connect without a free last action', () => {
  const { e, a, b, relay } = cable();
  b.pos = { x: 2, y: 5 };
  act(e, a, 'take-cable');
  a.turn = freshTurn(3);
  const run = relay.route(e, a)!;
  expect(run).toMatchObject({ use: 'plug-in', end: 'socket', cost: 3 });
  expect(run.legs).toHaveLength(2);
  for (const leg of run.legs) act(e, a, 'stride', { point: leg.path.at(-1)! });
  expect(a.pos).toEqual(run.to);
  expect(e.winner).toBeUndefined();
  expect(relay.route(e, a)).toMatchObject({ use: 'plug-in', cost: 1, legs: [] });
  act(e, a, 'plug-in');
  expect(relay.route(e, a)).toBeUndefined();
  expect(e.winner).toBe('party');
});

test('unreachable, exhausted and dropped cable previews leave the encounter unchanged', () => {
  const { e, a, b, relay } = cable();
  a.turn.actions = 0;
  expect(relay.route(e, a)).toBeUndefined();
  a.turn.actions = 1;
  for (let y = 0; y < 6; y++) e.grid.at({ x: 3, y })!.blocked = true;
  expect(relay.route(e, b)).toBeUndefined();
  act(e, a, 'take-cable');
  a.pos = { x: 5, y: 2 };
  relay.drop();
  expect(relay.route(e, b)).toMatchObject({ legs: [], cost: 1, use: 'take-cable' });
  expect(relay.plug).toEqual(a.pos);
  expect(relay.holder).toBeUndefined();
});
