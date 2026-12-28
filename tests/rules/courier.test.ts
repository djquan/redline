import { expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { momentum, parcel } from '../../src/rules/courier';
import { actionsFor, sortie } from '../../src/rules/actions';
import { problems, toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { freshTurn } from '../../src/rules/creature';
import { CLASSES } from '../../src/rules/data/options';
import { outfit, randomBuild, restyle, settle } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';

function courier(route = 'post-road') {
  const rng = new SeededRng(22);
  const b = randomBuild('runner', () => rng.next(), { ancestry: 'human', cls: 'courier' });
  return restyle(outfit(settle({ ...b, subclass: route, classFeats: ['emergency-parcel'] }, () => rng.next())));
}

const path = (x: number, n: number) => Array.from({ length: n + 1 }, (_, i) => ({ x: x + i, y: 5 }));
const charged = (c: ReturnType<typeof toCreature>) => c.effects.some(x => x.id === 'momentum');

test('a courier is legal, with a satchel and a melee weapon', () => {
  expect(CLASSES.courier).toBeDefined();
  const b = courier();
  expect(problems(b)).toEqual([]);
  expect(b.look.features).toContain('satchel');
  expect(toCreature(b).attacks[0]!.melee).toBe(true);
});

test.each([['post-road', 3, 4.5], ['back-streets', 2, 3.5]] as const)('the %s route previews the same bonus that a stride earns', (route, n, damage) => {
  const c = toCreature(courier(route)), w = foe('wolf'), e = arena([[c, 3, 5], [w, 4 + n, 5]]);
  const before = e.expected(c, c.attacks[0]!, w)[0];
  const predicted = sortie(e, c, w)!.preview.damage![0];
  expect(predicted - before).toBe(damage);
  expect(charged(c)).toBe(false);
  drive(e.walk(c, path(3, n)));
  expect(charged(c)).toBe(true);
  expect(e.expected(c, c.attacks[0]!, w)[0]).toBe(predicted);
  const result = drive(e.strike(c, c.attacks[0]!, w));
  expect(result.result.degree).toBeGreaterThanOrEqual(2);
  expect(charged(c)).toBe(false);
  drive(e.walk(c, path(3 + n, n)));
  expect(charged(c)).toBe(false);
});

test('being flung, taking short walks or missing cannot spend or grant a delivery', () => {
  const c = toCreature(courier()), w = foe('wolf'), e = arena([[c, 1, 5], [w, 11, 5]]);
  drive(e.walk(c, path(1, 3), { forced: true }));
  drive(e.walk(c, path(4, 2)));
  drive(e.walk(c, path(6, 1)));
  expect(charged(c)).toBe(false);
  drive(e.walk(c, path(7, 3)));
  w.ac = 80;
  drive(e.strike(c, c.attacks[0]!, w));
  expect(charged(c)).toBe(true);
});

test('a courier can give the die to an adjacent friend who can spend it on one hit', () => {
  const c = toCreature(courier()), m = hero('maren'), w = foe('wolf'), e = arena([[c, 1, 5], [m, 5, 5], [w, 6, 5]]);
  const actHere = () => act(e, c, 'relay', { creatures: [m.id] });
  actHere();
  expect(charged(m)).toBe(false);
  drive(e.walk(c, path(1, 3)));
  const before = e.expected(m, m.attacks[0]!, w)[0];
  actHere();
  expect([charged(c), charged(m), c.turn.actions]).toEqual([false, true, 3]);
  expect(e.expected(m, m.attacks[0]!, w)[0] - before).toBe(4.5);
  drive(e.strike(m, m.attacks[0]!, w));
  expect(charged(m)).toBe(false);
});

test('the emergency parcel can wake a friend and cannot be reused after a new run-up', () => {
  const c = toCreature(courier()), pip = hero('pip'), e = arena([[c, 1, 5], [pip, 5, 5], [foe('wolf'), 12, 4]]);
  pip.hp = 0; pip.dying = 1;
  drive(e.walk(c, path(1, 3)));
  act(e, c, 'emergency-parcel', { creatures: [pip.id] });
  expect(pip.hp).toBeGreaterThan(0);
  expect(pip.dying).toBe(0);
  expect(charged(c)).toBe(false);
  expect(c.turn.actions).toBe(2);
  c.turn = freshTurn();
  drive(e.walk(c, path(4, 3)));
  expect(charged(c)).toBe(true);
  expect(actionsFor(e, c).find(a => a.id === 'emergency-parcel' && !a.blocked)).toBeUndefined();
});

test('Long Throw goes twenty feet, never allows a chain and Second Wind pays out once', () => {
  const c = toCreature({ ...courier(), level: 4, learned: ['long-throw', 'second-wind'] });
  const next = toCreature({ ...courier(), id: 'second' }), far = hero('maren');
  const e = arena([[c, 1, 5], [next, 8, 5], [far, 9, 5], [foe('wolf'), 12, 5]]);
  c.hp = 1;
  drive(e.walk(c, path(1, 3)));
  act(e, c, 'relay', { creatures: [far.id] });
  expect([charged(far), charged(c), c.hp]).toEqual([false, true, 1]);
  act(e, c, 'relay', { creatures: [next.id] });
  expect(charged(next)).toBe(true);
  expect(c.hp).toBeGreaterThan(1);
  const recovered = c.hp;
  act(e, next, 'relay', { creatures: [far.id] });
  expect([charged(next), charged(far)]).toEqual([true, false]);
  c.turn = freshTurn();
  drive(e.walk(c, path(4, 3)));
  act(e, c, 'relay', { creatures: [next.id] });
  expect(charged(c)).toBe(true);
  act(e, c, 'relay', { creatures: [far.id] });
  expect(charged(far)).toBe(true);
  expect(c.hp).toBe(recovered);
});

test('a spare delivery expires at the end of the recipient’s turn, even if unused', () => {
  const c = toCreature(courier()), m = hero('maren'), wolf = foe('wolf');
  c.initiative = 90; m.initiative = 50;
  const e = arena([[c, 1, 5], [m, 5, 5], [wolf, 17, 15]]);
  e.round = 0;
  const flow = e.run();
  let s = flow.next();
  const next = () => { while (!s.done && 'event' in s.value) s = flow.next(); };
  next();
  expect(e.active).toBe(c);
  s = flow.next({ action: 'stride', target: { point: { x: 4, y: 5 } } }); next();
  s = flow.next({ action: 'relay', target: { creatures: [m.id] } }); next();
  s = flow.next({ action: 'end' }); next();
  expect(e.active).toBe(m);
  expect(charged(m)).toBe(true);
  s = flow.next({ action: 'end' }); next();
  expect(charged(m)).toBe(false);
});

test('Chain Letter doubles a solo delivery without spending an action or a second run', () => {
  const c = toCreature({ ...courier('back-streets'), level: 5 }), w = foe('wolf');
  const e = arena([[c, 2, 5], [w, 5, 5]]);
  const letters = () => actionsFor(e, c).find(a => a.id === 'chain-letter');
  expect(letters()?.blocked).toMatch(/Run 2/);
  act(e, c, 'stride', { point: { x: 4, y: 5 } });
  expect(momentum(c)?.momentum).toBe('1d6');
  const ordinary = e.expected(c, c.attacks[0]!, w)[0];
  expect(decide(e, c)).toEqual({ action: 'chain-letter' });
  act(e, c, 'chain-letter');
  expect(c.turn.actions).toBe(2);
  expect(e.expected(c, c.attacks[0]!, w)[0]).toBe(ordinary + 3.5);
  expect(letters()?.blocked).toContain('Used');
  act(e, c, 'chain-letter');
  expect(momentum(c)?.momentum).toBe('2d6');
  drive(e.strike(c, c.attacks[0]!, w));
  expect(momentum(c)).toBeUndefined();
});

test('a letter copies the original die to visible friends only, including after the last action', () => {
  const c = toCreature({ ...courier(), level: 5 }), w = foe('wolf'), near = hero('maren'), far = hero('grukka');
  const other = toCreature({ ...courier(), id: 'runner2', level: 5 }), busy = hero('pip'), hidden = hero('ilyrene');
  const e = arena([[c, 1, 5], [near, 7, 5], [far, 8, 5], [other, 4, 4], [busy, 4, 6], [hidden, 4, 2], [w, 5, 5]]);
  e.grid.at({ x: 4, y: 3 })!.sight = true;
  e.apply(busy, parcel(other, busy, '1d6'));
  c.turn.actions = 1;
  act(e, c, 'stride', { point: { x: 4, y: 5 } });
  expect(c.turn.actions).toBe(0);
  const { events } = act(e, c, 'chain-letter');
  expect(events).toContainEqual({ t: 'letters', id: c.id, targets: [near.id, other.id] });
  expect(momentum(c)?.momentum).toBe('2d8');
  expect(momentum(near)).toEqual(parcel(c, near, '1d8'));
  expect(momentum(other)).toEqual(parcel(c, other, '1d8'));
  expect(actionsFor(e, other).find(a => a.id === 'chain-letter')?.blocked).toContain('received');
  expect(momentum(busy)).toEqual(parcel(other, busy, '1d6'));
  expect([w, far, hidden].some(charged)).toBe(false);
});

test('Priority Mail improves the aim of just the people carrying a Chain Letter', () => {
  const c = toCreature({ ...courier(), level: 7, learned: ['priority-mail'] }), m = hero('maren'), p = hero('pip'), x = foe('orc-veteran');
  const e = arena([[c, 2, 5], [m, 6, 6], [p, 10, 5], [x, 6, 5]]);
  const bonuses = () => [c, m, p].map(who => e.mods(who, 'attack').total);
  act(e, c, 'stride', { point: { x: 5, y: 5 } });
  expect(bonuses()).toEqual([0, 0, 0]);
  expect(actionsFor(e, c).find(a => a.id === 'chain-letter')?.effect?.(m)).toContain('+2 to hit');
  act(e, c, 'chain-letter');
  expect(bonuses()).toEqual([2, 2, 0]);
  x.ac = 0;
  drive(e.strike(c, c.attacks[0]!, x));
  expect(bonuses()).toEqual([0, 2, 0]);
});

const runner = (route = 'post-road') => toCreature({ ...courier(route), level: 9, learned: ['round-trip'] });

test('Round Trip returns to the start of the run for free and replaces spent Momentum', () => {
  const c = runner(), m = hero('maren'), x = foe('orc-veteran');
  const e = arena([[c, 1, 5], [m, 4, 6], [x, 5, 5]]);
  const start = c.pos;
  const trip = () => actionsFor(e, c).find(a => a.id === 'round-trip')!;
  expect(trip().blocked).toMatch(/Momentum/);
  act(e, c, 'stride', { point: { x: 4, y: 5 } });
  act(e, c, 'relay', { creatures: [m.id] });
  expect(charged(c)).toBe(false);
  expect(trip().blocked).toBeNull();
  x.reaction = true;
  const before = c.turn.actions;
  act(e, c, 'round-trip', { point: { x: 2, y: 5 } });
  expect(c.pos.x).toBe(4);
  act(e, c, 'round-trip', { point: start });
  expect([x.reaction, c.pos, c.turn.actions]).toEqual([true, start, before]);
  expect([momentum(c)?.momentum, momentum(m)?.momentum]).toEqual(['1d8', '1d8']);
  expect(trip().blocked).toBe('Used this fight');
});

test('a courier cannot return from a forced move, a vanished opening or a previous turn', () => {
  const c = runner('back-streets'), w = foe('wolf');
  const e = arena([[c, 1, 5], [w, 12, 5]]);
  const trip = () => actionsFor(e, c).find(a => a.id === 'round-trip')!;
  drive(e.walk(c, path(1, 2), { forced: true }));
  expect(trip().blocked).toMatch(/Momentum/);
  drive(e.walk(c, path(3, 2)));
  expect(trip().blocked).toBeNull();
  w.pos.x = 3;
  expect(trip().blocked).toMatch(/occupied/);
  w.pos.x = 6;
  drive(e.afflict(c, 'grabbed', 1, w));
  expect(trip().blocked).toContain('held');
  e.drop(c, 'grabbed');
  c.turn = freshTurn();
  expect(trip().blocked).toMatch(/Momentum/);
});

test('the free return keeps the doubled delivery and works with no actions left', () => {
  const c = runner('back-streets'), w = foe('wolf');
  const e = arena([[c, 1, 5], [w, 5, 5]]);
  const start = c.pos;
  drive(e.walk(c, path(1, 2)));
  act(e, c, 'chain-letter');
  c.turn.actions = 0;
  act(e, c, 'round-trip', { point: start });
  expect(c.pos).toEqual(start);
  expect(momentum(c)?.momentum).toBe('2d6');
  expect(c.turn.actions).toBe(0);
});

test('an automated courier can disengage after spending Momentum and deliver again', () => {
  const c = runner(), m = hero('maren'), w = foe('wolf');
  const e = arena([[c, 1, 5], [m, 4, 6], [w, 5, 5]]);
  const start = c.pos;
  drive(e.walk(c, path(1, 3)));
  act(e, c, 'relay', { creatures: [m.id] });
  c.turn.actions = 0;
  expect(decide(e, c)).toEqual({ action: 'round-trip', target: { point: start } });
});
