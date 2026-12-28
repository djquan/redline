import { expect, test } from 'vitest';
import { freeMove } from '../../src/game/auto-end';
import { actionsFor } from '../../src/rules/actions';
import { BOONS } from '../../src/rules/boons';
import { problems, toCreature } from '../../src/rules/character';
import type { Answer } from '../../src/rules/encounter';
import { PREMADES, idleFeats } from '../../src/rules/premades';
import { act, arena, d20, foe, hero, LoadedDice } from './harness';

test('at zero actions, only a usable free move keeps the turn open', () => {
  const bard = hero('fizzwick'), friend = hero('maren');
  bard.bond = 'devoted';
  const e = arena([[bard, 3, 4], [friend, 14, 4], [foe('wolf'), 7, 4]]);
  bard.turn.actions = 0;
  const ready = () => actionsFor(e, bard).filter(a => freeMove(e, bard, a)).map(a => a.id);
  expect(ready()).toEqual([]);
  friend.pos = { x: 3, y: 5 };
  expect(ready()).toEqual(['signature']);
  act(e, bard, 'signature', { creatures: [friend.id] });
  expect(ready()).toEqual([]);
});

test.each([
  { hands: { main: 'greatsword' }, free: false },
  { hands: { main: 'longsword', off: 'buckler' }, free: true },
  { hands: { main: 'hatchet' }, free: true },
])('switching out and back preserves hand use for $hands', ({ hands, free }) => {
  const build = { ...PREMADES[0]!, armor: 'clothing', items: {}, hands, altHands: { main: 'dagger' } };
  expect(problems(build)).toEqual([]);
  const c = toCreature(build), e = arena([[c, 5, 5], [foe('giant-rat'), 6, 5]]);
  c.feats.add('battle-medicine'); c.feats.add('snagging-strike');
  const enabled = () => ['grapple', 'battle-medicine', 'snagging-strike'].map(id => actionsFor(e, c).some(a => a.id === id && !a.blocked));
  expect(enabled()).toEqual([free, free, free]);
  act(e, c, 'swap');
  expect(enabled()).toEqual([true, true, true]);
  act(e, c, 'swap');
  expect(enabled()).toEqual([free, free, free]);
});

test('Battle Medicine rejects a dead ally without spending the action or treatment, but can save a dying one', () => {
  const c = hero('ilyrene'), dead = hero('maren'), down = hero('pip');
  BOONS.kit!.grant(c);
  Object.assign(dead, { hp: 0, dead: true });
  Object.assign(down, { hp: 0, dying: 1 });
  const e = arena([[c, 5, 5], [dead, 5, 6], [down, 6, 5], [foe('wolf'), 15, 15]], new LoadedDice([d20(10), [3, 8], [4, 8]]));
  act(e, c, 'battle-medicine', { creatures: [dead.id] });
  expect([c.turn.actions, dead.used.has('battle-medicine')]).toEqual([3, false]);
  act(e, c, 'battle-medicine', { creatures: [down.id] });
  expect([c.turn.actions, down.hp, down.dying]).toEqual([2, 7, 0]);
});

test('a first aid kit fits only when the holder can free a hand in combat', () => {
  const kit = BOONS.kit!;
  expect(kit.fits(hero('pip'))).toBe(false);
  const c = toCreature({ ...PREMADES[1]!, altHands: { main: 'dagger' } });
  expect(kit.fits(c)).toBe(true);
  kit.grant(c);
  const e = arena([[c, 5, 5], [foe('wolf'), 15, 15]]);
  const medicine = () => actionsFor(e, c).find(a => a.id === 'battle-medicine');
  expect(medicine()?.blocked).toBe('Needs a free hand');
  act(e, c, 'swap');
  expect(medicine()?.blocked).toBeFalsy();
});

function round() {
  const a = hero('maren'), b = hero('pip'), rat = foe('giant-rat');
  a.initiative = 100; b.initiative = 50; rat.initiative = -100;
  const e = arena([[a, 4, 4], [b, 5, 5], [rat, 18, 18]]);
  e.round = 0;
  const flow = e.run();
  const turn = (answer?: Answer) => {
    let step = flow.next(answer);
    while (!step.done && 'event' in step.value) step = flow.next();
    if (step.done || !('ask' in step.value) || step.value.ask.kind !== 'turn') throw Error('Expected a hero turn');
    return step.value.ask.id;
  };
  return { e, a, b, rat, turn };
}

test('two heroes can each delay once without renewing reactions or expiring effects twice', () => {
  const { a, b, turn } = round();
  a.effects.push({ id: 'guard', name: 'Guard', source: b.id, expires: { when: 'start', who: a.id, turns: 2 } });
  expect(turn()).toBe(a.id);
  expect(turn({ action: 'delay' })).toBe(b.id);
  a.reaction = false;
  expect(turn({ action: 'delay' })).toBe(a.id);
  expect(a.reaction).toBe(false);
  expect(a.effects.find(x => x.id === 'guard')?.expires?.turns).toBe(1);
  expect(turn({ action: 'delay' })).toBe(a.id);
  expect(turn({ action: 'end' })).toBe(b.id);
});

test('the last actor has nobody to delay behind', () => {
  const { a, b, rat, turn, e } = round();
  rat.initiative = 150;
  expect(turn()).toBe(a.id);
  expect(e.canDelay(a)).toBe(true);
  expect(turn({ action: 'end' })).toBe(b.id);
  expect(e.canDelay(b)).toBe(false);
  expect(turn({ action: 'delay' })).toBe(b.id);
  expect(turn({ action: 'end' })).toBe(a.id);
  expect(e.canDelay(a)).toBe(true);
});

test('Snagging Strike can use a buckler or a suitable backup, but cannot combine two kits', () => {
  const base = { ...PREMADES[0]!, classFeats: ['snagging-strike'] };
  expect(idleFeats({ ...base, hands: { main: 'longsword', off: 'buckler' } })).toEqual([]);
  expect(idleFeats({ ...base, altHands: { main: 'dagger' } })).toEqual([]);
  expect(idleFeats({ ...base, altHands: { main: 'fist' } })).toHaveLength(1);
});

test('Brannoch can put his shield away to use his field medic training', () => {
  const c = hero('brannoch'), e = arena([[c, 5, 5], [foe('wolf'), 15, 15]]);
  act(e, c, 'swap');
  expect(actionsFor(e, c).some(x => x.id === 'battle-medicine' && !x.blocked)).toBe(true);
});
