import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { condition } from '../../src/rules/creature';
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
