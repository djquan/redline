import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { act, arena, drive, foe, hero } from './harness';

function escort() {
  const fighter = hero('maren'), ally = hero('pip'), orc = foe('orc-scrapper');
  const e = arena([[fighter, 3, 2], [ally, 3, 3], [orc, 4, 3]]);
  const guard = (who = ally) => act(e, fighter, 'guard-ally', { creatures: [who.id] });
  const hit = (yes = true, amount = 9) => drive(e.harm(ally, [{ type: 'slashing', amount }], orc, { strike: true }), () => yes);
  return { fighter, ally, orc, e, guard, hit };
}

test('guarding spends one action to put your block between a friend and a weapon', () => {
  const { fighter, ally, guard, hit } = escort();
  guard();
  expect(fighter.turn.actions).toBe(2);
  expect(fighter.shield?.raised).toBe(false);
  expect(hit().asks).toMatchObject([{ kind: 'reaction', id: fighter.id, name: 'Guard Ally' }]);
  expect(fighter.reaction).toBe(false);
  expect(fighter.shield!.hp).toBe(16);
  expect(ally.maxHp - ally.hp).toBe(4);
  expect(fighter.hp).toBe(fighter.maxHp);
  expect(hit().asks).toEqual([]);
});

test('a declined block stays available, but never for spells, fire or a distant ally', () => {
  const { fighter, ally, orc, e, guard, hit } = escort();
  guard();
  expect(hit(false, 1).asks).toHaveLength(1);
  expect(fighter.reaction).toBe(true);
  expect(drive(e.harm(ally, [{ type: 'fire', amount: 1 }], orc, { strike: true })).asks).toEqual([]);
  expect(drive(e.harm(ally, [{ type: 'bludgeoning', amount: 1 }], orc, { magical: true })).asks).toEqual([]);
  ally.pos = { x: 8, y: 8 };
  expect(hit(true, 1).asks).toEqual([]);
  ally.pos = { x: 3, y: 3 };
  expect(hit(true, 5).asks).toHaveLength(1);
  expect(fighter.shield!.hp).toBe(20);
  expect(ally.maxHp - ally.hp).toBe(4);
});

test('a broken or stowed shield and a spent reaction cannot protect another character', () => {
  const { fighter, ally, orc, guard, e, hit } = escort();
  for (const target of [fighter, orc]) guard(target);
  expect(fighter.turn.actions).toBe(3);
  const ready = () => actionsFor(e, fighter).some(a => a.id === 'guard-ally' && !a.blocked);
  fighter.reaction = false;
  expect(ready()).toBe(false);
  fighter.reaction = true;
  expect(ready()).toBe(true);
  const shield = fighter.shield!;
  shield.hp = 10;
  expect(ready()).toBe(false);
  shield.hp = 20;
  guard();
  expect(ready()).toBe(false);
  delete fighter.shield;
  expect(hit(true, 1).asks).toEqual([]);
  fighter.shield = shield;
  fighter.reaction = false;
  expect(hit(true, 1).asks).toEqual([]);
  fighter.reaction = true;
  shield.hp = 10;
  expect(hit(true, 1).asks).toEqual([]);
  expect(ally.maxHp - ally.hp).toBe(3);
});

test('an ally who blocks for themselves never spends a second shield on the same blow', () => {
  const { fighter, orc } = escort(), dwarf = hero('brannoch');
  const e = arena([[fighter, 2, 3], [dwarf, 3, 3], [orc, 4, 3]]);
  act(e, fighter, 'guard-ally', { creatures: [dwarf.id] });
  expect(fighter.turn.actions).toBe(2);
  dwarf.feats.add('shield-block'); dwarf.shield!.raised = true;
  const { asks } = drive(e.harm(dwarf, [{ type: 'slashing', amount: 9 }], orc, { strike: true }));
  expect(asks).toMatchObject([{ id: dwarf.id, name: 'Shield Block' }]);
  expect(fighter.reaction).toBe(true);
});

test('interception identifies both riders and reports no more than the incoming damage', () => {
  const { fighter, ally, guard, hit, orc } = escort();
  guard();
  expect(hit(false).events.some(ev => ev.t === 'block')).toBe(false);
  expect(hit(true, 2).events.filter(ev => ev.t === 'block')).toEqual([
    { t: 'block', id: fighter.id, target: ally.id, source: orc.id, amount: 2 },
  ]);
});

test('a spent Shield spell tells the same story in the log and at the point of impact', () => {
  const mage = hero('ilyrene'), orc = foe('orc-scrapper');
  const e = arena([[mage, 3, 2], [orc, 4, 2]]);
  act(e, mage, 'cast:shield:0');
  const { events } = drive(e.harm(mage, [{ type: 'fire', amount: 3 }], orc, { magical: true }));
  expect(events.filter(ev => ev.t === 'block')).toEqual([
    { t: 'block', id: mage.id, target: mage.id, source: orc.id, amount: 3, magic: true },
  ]);
  expect(events.some(ev => ev.t === 'log' && ev.text.includes('absorbs 3'))).toBe(true);
  expect(mage.hp).toBe(mage.maxHp);
});
