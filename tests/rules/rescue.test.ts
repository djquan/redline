import { decide } from '../../src/rules/ai';
import { expect, test } from 'vitest';
import { lampRescues, trackMoves } from '../../src/rules/rescue';
import { actionsFor } from '../../src/rules/actions';
import { condition } from '../../src/rules/creature';
import { fireRisk, lightGround } from '../../src/rules/fire-ray';
import { act, arena, drive, foe, hero } from './harness';

function platform() {
  const a = hero('maren'), b = hero('pip'), guard = foe('wight');
  guard.feats.add('reactive-strike');
  const e = arena([[a, 5, 4], [b, 5, 6], [guard, 6, 6]]);
  const pull = () => actionsFor(e, a).find(x => x.id === 'pull-clear');
  const run = (id = b.id) => act(e, a, 'pull-clear', { creatures: [id] });
  return { e, a, b, guard, pull, run };
}

test('pull a friend out of the express lane without spending their turn or drawing a strike', () => {
  const { e, a, b, guard, pull, run } = platform();
  expect(pull()).toBeUndefined();
  e.express = 5;
  const hp = b.hp, actions = b.turn.actions;
  expect(pull()?.blocked).toBeNull();
  const { events } = run();
  expect(events.some(ev => ev.t === 'step' && ev.kind === 'forced' && ev.id === b.id)).toBe(true);
  expect(e.inLane(b)).toBe(false);
  expect(e.gap(a, b)).toBe(5);
  expect(a.pos).toEqual({ x: 5, y: 4 });
  expect([a.turn.actions, b.turn.actions, guard.reaction, b.hp]).toEqual([2, actions, true, hp]);
  run();
  expect(a.turn.actions).toBe(2);
});

test('a friend in burning oil can be hauled to dry ground', () => {
  const { e, a, b, pull, run } = platform();
  e.slicken([b.pos], 10, 'oil');
  expect(pull()).toBeUndefined();
  drive(e.ignite([b.pos]));
  expect(e.burning(b)).toBeTruthy();
  run();
  expect(e.burning(b)).toBeFalsy();
  expect(a.turn.actions).toBe(2);
});

test('Pull Clear avoids every Fire Ray square and skips friends who resist all the damage', () => {
  const a = hero('maren'), b = hero('pip'), c = hero('brannoch'), brute = foe('zombie-brute');
  const e = arena([[a, 5, 4], [b, 5, 7], [c, 2, 7], [brute, 5, 5]]);
  drive(lightGround(e, c, brute));
  brute.pos = { x: 10, y: 10 };
  b.pos = { x: 5, y: 6 };
  const pull = () => actionsFor(e, a).find(x => x.id === 'pull-clear');
  b.resist = { fire: 6 };
  expect(pull()).toBeUndefined();
  b.resist = {};
  expect(fireRisk(e, b)).toBe('1d6');
  const to = pull()!.destination!(b)!;
  expect(fireRisk(e, b, to)).toBeUndefined();
  expect(to).toEqual({ x: 4, y: 5 });
  const hp = b.hp;
  act(e, a, 'pull-clear', { creatures: [b.id] });
  expect(b.pos).toEqual(to);
  expect(b.hp).toBe(hp);
  expect(pull()).toBeUndefined();
});

test.each(['track', 'lamp'])('%s escape plans skip destinations on Fire Ray ground', kind => {
  const c = hero('grukka'), a = hero('maren'), caster = hero('brannoch'), dog = foe('wolf');
  const e = arena([[c, 8, 8], [a, 12, 8], [caster, 3, 3], [dog, 8, 16]]);
  if (kind === 'track') e.express = 8;
  else {
    c.feats.add('rescue-lamp');
    a.hp = 0;
  }
  const plans = kind === 'track' ? trackMoves : lampRescues;
  const move = () => plans(e, c, actionsFor(e, c))[0]!.to;
  const first = move(), away = dog.pos;
  dog.pos = first;
  drive(lightGround(e, caster, dog));
  dog.pos = away;
  expect(fireRisk(e, c, first)).toBe('1d6');
  expect(fireRisk(e, c, move())).toBeUndefined();
  c.resist = { fire: 6 };
  expect(move()).toEqual(first);
});

test.each(['self', 'foe', 'held', 'prone helper', 'trapped helper', 'too far', 'down', 'wall', 'no landing', 'no actions'])('no illegal pull or charge for %s', reason => {
  const { e, a, b, guard, run } = platform();
  e.express = 5;
  if (reason === 'held') { drive(e.afflict(b, 'grabbed', 1, guard)); expect(condition(b, 'grabbed')).toBe(1); }
  if (reason === 'prone helper') drive(e.afflict(a, 'prone', 1, guard));
  if (reason === 'trapped helper') a.pos.y = 5;
  if (reason === 'too far') b.pos = { x: 9, y: 6 };
  if (reason === 'down') b.hp = 0;
  if (reason === 'wall') for (let x = 3; x <= 7; x++) e.grid.at({ x, y: 5 })!.blocked = true;
  if (reason === 'no landing') for (const x of [4, 6]) e.electrify({ x, y: 4 });
  if (reason === 'no actions') a.turn.actions = 0;
  const before = structuredClone([a.pos, b.pos, guard.pos, a.turn.actions]);
  run(reason === 'self' ? a.id : reason === 'foe' ? guard.id : b.id);
  expect([a.pos, b.pos, guard.pos, a.turn.actions]).toEqual(before);
});

test('the platform warning offers legal rescues, then clears as soon as Pip is safe', () => {
  const { e, a, b, run } = platform();
  const report = () => trackMoves(e, a, actionsFor(e, a));
  expect(report()).toEqual([]);
  e.express = 5;
  expect(report()).toMatchObject([{ action: { id: 'pull-clear' }, who: { id: b.id } }]);
  const to = report()[0]!.to;
  run();
  expect(b.pos).toEqual(to);
  expect(report()).toEqual([]);
});

test('a Step takes priority over a Stride and avoids a Reactive Strike', () => {
  const { e, b, guard } = platform();
  e.express = 6;
  const actions = actionsFor(e, b), [exit] = trackMoves(e, b, actions);
  expect(exit!.action.id).toBe('step');
  expect(e.inLane(b, exit!.to)).toBe(false);
  expect(b.turn.actions).toBe(3);
  act(e, b, exit!.action.id, { point: exit!.to });
  expect(b.turn.actions).toBe(2);
  expect(guard.reaction).toBe(true);
  expect(b.pos).toEqual(exit!.to);
});

test('when a Step is too short, only offer a Stride free of hazards and reactions', () => {
  const c = hero('maren'), guard = foe('wight'), e = arena([[c, 9, 9], [guard, 10, 9]]);
  const exits = () => trackMoves(e, c, actionsFor(e, c));
  e.express = 8;
  guard.feats.add('reactive-strike');
  expect(exits()).toEqual([]);
  guard.reaction = false;
  const [first] = exits();
  expect(first!.action.id).toBe('stride');
  expect(e.inLane(c, first!.to)).toBe(false);
  e.slicken([first!.to], 10, 'oil');
  drive(e.ignite([first!.to]));
  expect(exits()[0]!.to).not.toEqual(first!.to);
  c.turn.actions = 0;
  expect(exits()).toEqual([]);
  c.turn.actions = 3;
  drive(e.afflict(c, 'grabbed', 1, guard));
  expect(exits()).toEqual([]);
});

test('the lamp plans one legal Stride per fallen friend and starts with the one closest to death', () => {
  const c = hero('grukka'), a = hero('maren'), b = hero('pip'), dog = foe('wolf');
  const e = arena([[c, 8, 8], [a, 2, 8], [b, 14, 8], [dog, 8, 16]]);
  c.feats.add('rescue-lamp');
  a.hp = b.hp = 0;
  a.dying = 1; b.dying = 3;
  b.feats.add('house-call');
  const plans = () => lampRescues(e, c, actionsFor(e, c));
  const [first, second] = plans();
  expect(first!.patient).toBe(b);
  expect(second!.patient).toBe(a);
  expect(first!.heal).toBe(Math.min(17, b.maxHp));
  expect(c.turn.actions).toBe(3);
  expect(c.used.has('rescue-lamp')).toBe(false);
  expect(decide(e, c)).toEqual({ action: 'stride', target: { point: first!.to } });
  act(e, c, first!.action.id, { point: first!.to });
  expect([c.turn.actions, b.dying, b.hp, a.hp]).toEqual([2, 0, first!.heal, 0]);
  expect(plans()).toEqual([]);
});

test('a rescue must actually reach its patient without provoking, crossing fire, slipping or landing under a train', () => {
  const c = hero('grukka'), a = hero('maren'), guard = foe('wight');
  const e = arena([[c, 3, 4], [a, 9, 4], [guard, 2, 4]]);
  a.hp = 0;
  const plans = () => lampRescues(e, c, actionsFor(e, c));
  expect(plans()).toEqual([]);
  c.feats.add('rescue-lamp');
  guard.feats.add('reactive-strike');
  expect(plans()).toEqual([]);
  guard.reaction = false;
  expect(plans()).toHaveLength(1);
  e.express = 4;
  expect(plans().every(move => !e.inLane(c, move.to))).toBe(true);
  e.express = null;
  const stripe = Array.from({ length: e.grid.h }, (_, y) => ({ x: 5, y }));
  e.slicken(stripe, 15, 'oil');
  expect(plans()).toEqual([]);
  drive(e.ignite(stripe));
  expect(plans()).toEqual([]);
  e.spills.length = 0;
  c.turn.actions = 0;
  expect(plans()).toEqual([]);
  c.turn.actions = 1;
  a.dead = true;
  expect(plans()).toEqual([]);
});

test('the route never promises the lamp to someone who would lose out to another patient', () => {
  const c = hero('grukka'), maren = hero('maren'), pip = hero('pip');
  const e = arena([[c, 2, 5], [maren, 7, 5], [pip, 8, 5], [foe('wolf'), 16, 9]]);
  c.feats.add('rescue-lamp');
  maren.hp = pip.hp = 0;
  pip.dying = 3;
  expect(lampRescues(e, c, actionsFor(e, c)).map(move => move.patient.id)).toEqual(['maren']);
});

test('put a friend clear of the recording without moving the recording or spending their turn', () => {
  const a = hero('maren'), b = hero('pip'), r = foe('receiver');
  const e = arena([[a, 6, 4], [b, 6, 6], [r, 11, 5]]);
  drive(e.playback.record(e));
  const plans = () => trackMoves(e, a, actionsFor(e, a));
  expect(plans().map(p => p.action.id)).toEqual(['step', 'stride']);
  expect(actionsFor(e, a).find(x => x.id === 'pull-clear')?.blocked).toBe('Get clear first');
  act(e, a, 'return-call');
  const [pull] = plans();
  expect(pull?.action.id).toBe('pull-clear');
  expect(pull?.who).toBe(b);
  expect(e.playback.danger(b, pull!.to)).toBe(false);
  const recorded = b.pos;
  act(e, a, 'pull-clear', { creatures: [b.id] });
  expect(e.playback.marks).toEqual([recorded]);
  expect(b.pos).toEqual(pull!.to);
  expect([a.turn.actions, b.turn.actions]).toEqual([1, 3]);
  expect(plans()).toEqual([]);
  expect(drive(e.playback.discharge(e)).events.some(x => x.t === 'hurt')).toBe(false);
});

test('widened marks offer a diagonal exit, a safe Stride if boxed in, and no false promise under a grab', () => {
  const a = hero('maren'), r = foe('receiver');
  const e = arena([[a, 6, 6], [r, 12, 6]]);
  r.hp = Math.floor(r.maxHp / 2);
  drive(e.playback.record(e));
  const plan = () => trackMoves(e, a, actionsFor(e, a))[0];
  const step = plan();
  expect(step?.action.id).toBe('step');
  expect(e.playback.danger(a, step!.to)).toBe(false);
  for (const x of [5, 7]) for (const y of [5, 7]) e.grid.at({ x, y })!.blocked = true;
  const stride = plan();
  expect(stride?.action.id).toBe('stride');
  expect(e.playback.danger(a, stride!.to)).toBe(false);
  drive(e.afflict(a, 'grabbed', 1, r));
  expect(plan()).toBeUndefined();
});

test('a train rescue cannot put someone onto a live recording', () => {
  const a = hero('maren'), b = hero('pip'), r = foe('receiver');
  const e = arena([[a, 4, 4], [b, 4, 6], [r, 11, 5]]);
  e.express = 5;
  drive(e.playback.record(e));
  expect(trackMoves(e, a, actionsFor(e, a)).some(p => p.who === b)).toBe(false);
  act(e, a, 'return-call');
  const exit = trackMoves(e, a, actionsFor(e, a))[0];
  expect(exit?.who).toBe(b);
  expect(e.playback.danger(b, exit!.to) || e.inLane(b, exit!.to)).toBe(false);
});
