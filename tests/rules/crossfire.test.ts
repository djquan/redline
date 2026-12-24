import { expect, test } from 'vitest';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { crossfireBonus } from '../../src/rules/crossfire';
import { type Creature } from '../../src/rules/creature';
import { type Encounter } from '../../src/rules/encounter';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function opening() {
  const caller = hero('brannoch'), ally = hero('maren'), enemy = foe('wolf');
  const rng = new LoadedDice([d20(1), d20(1), d20(1)]);
  const e = arena([[caller, 2, 5], [ally, 7, 5], [enemy, 6, 5]], rng);
  const call = () => act(e, caller, 'crossfire', { creatures: [enemy.id] });
  const preview = () => strikePreview(e, ally, ally.attacks[0]!, enemy);
  return { caller, ally, enemy, e, call, preview, rng };
}

const action = (e: Encounter, c: Creature) => actionsFor(e, c).find(a => a.id === 'crossfire');
const marked = (c: Creature) => c.effects.some(x => x.id === 'crossfire');

test('Crossfire spends one action without raising attack penalties or rolling dice', () => {
  const { caller, ally, enemy, e, call, preview, rng } = opening();
  const before = preview();
  expect(action(e, caller)?.effect?.(enemy)).toContain(ally.name);
  call();
  expect(caller.turn.actions).toBe(2);
  expect(caller.turn.attacks).toBe(0);
  expect(caller.reaction).toBe(true);
  expect(action(e, caller)?.blocked).toBeTruthy();
  expect(preview().bonus).toBe(before.bonus + 3);
  expect(preview().notes.join()).toContain('Crossfire');
  expect(marked(enemy)).toBe(true);
  expect(rng.left).toBe(3);
});

test('angles are recalculated after a move, and a competing circumstance bonus does not stack', () => {
  const { caller, ally, enemy, e, call, preview } = opening();
  const base = preview().bonus;
  call();
  caller.pos = { x: 6, y: 2 };
  expect(preview().bonus).toBe(base + 1);
  const buff = { stat: 'attack' as const, type: 'circumstance' as const, value: 2, label: 'steady' };
  expect(e.attackBonus(ally, ally.attacks[0]!, enemy, { bonus: [buff] }).total).toBe(base + 2);
  caller.pos = { x: 2, y: 5 };
  expect(preview().bonus).toBe(base + 3);
});

test('the caller cannot cash in their own signal, the next allied Strike uses it even on a miss', () => {
  const { caller, ally, enemy, e, call } = opening();
  caller.pos = { x: 5, y: 5 };
  const before = e.attackBonus(caller, caller.attacks[0]!, enemy);
  call();
  expect(e.attackBonus(caller, caller.attacks[0]!, enemy)).toEqual(before);
  drive(e.strike(caller, caller.attacks[0]!, enemy));
  expect(marked(enemy)).toBe(true);
  e.active = ally;
  const { events } = drive(e.strike(ally, ally.attacks[0]!, enemy));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('+3 Crossfire'))).toBe(true);
  expect(marked(enemy)).toBe(false);
  expect(e.attackBonus(ally, ally.attacks[0]!, enemy).notes.join()).not.toContain('Crossfire');
});

test('an unspent signal expires on the caller’s next turn and another ally cannot overwrite it', () => {
  const { caller, ally, enemy, e, call } = opening();
  call();
  const aim = action(e, ally)!.aim;
  expect(aim.kind === 'creature' && aim.why(enemy)).toBeTruthy();
  caller.initiative += 100;
  const rounds = e.run();
  for (let s = rounds.next(); !s.done; s = rounds.next()) {
    if ('ask' in s.value) { expect(s.value.ask.id).toBe(caller.id); break; }
  }
  expect(marked(enemy)).toBe(false);
});

test('no solo, guest or foe signal, no friendly or distant target, no benefit from a fallen caller', () => {
  const { caller, ally, enemy, e, call, preview } = opening();
  const aim = action(e, caller)!.aim;
  if (aim.kind !== 'creature') throw Error('Expected a single target');
  expect(aim.why(ally)).toBeTruthy();
  enemy.pos.x = 10;
  expect(aim.why(enemy)).toBeTruthy();
  enemy.pos.x = 6;
  const before = preview().bonus;
  call();
  caller.hp = 0;
  expect(preview().bonus).toBe(before);
  expect(action(e, enemy)).toBeUndefined();
  ally.guest = true;
  expect(action(e, ally)).toBeUndefined();
  expect(action(e, caller)).toBeUndefined();
});

test('an angle preview uses the proposed square without moving anyone or consuming the call', () => {
  const { caller, ally, enemy, e, call, rng } = opening();
  call();
  expect(crossfireBonus(e, ally, enemy, { x: 4, y: 5 })).toBe(1);
  expect(crossfireBonus(e, ally, enemy, { x: 10, y: 5 })).toBe(3);
  expect(crossfireBonus(e, caller, enemy, { x: 11, y: 5 })).toBe(0);
  expect(ally.pos).toEqual({ x: 7, y: 5 });
  expect(marked(enemy)).toBe(true);
  expect(rng.left).toBe(3);
});
