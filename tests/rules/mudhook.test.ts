import { expect, test } from 'vitest';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { arena, drive, foe, hero } from './harness';

function setup() {
  const hook = foe('mudhook'), mark = hero('maren'), pip = hero('pip');
  const e = arena([[hook, 11, 7], [mark, 4, 7], [pip, 3, 2]]);
  const chain = hook.attacks.find(a => a.range)!;
  const hit = (amount = 1) => drive(e.land(hook, chain, mark, [{ type: chain.type, amount }], false));
  return { hook, mark, pip, hit, e };
}

test('the Mudhook belongs to the continuation and winds a target in three squares on a damaging hit', () => {
  const { hook, mark, hit } = setup();
  expect(RUN_FOES.some(m => m.id === 'mudhook')).toBe(false);
  hit(0);
  expect(mark.pos).toEqual({ x: 4, y: 7 });
  hit();
  expect(mark.pos).toEqual({ x: 7, y: 7 });
  hit();
  expect(mark.pos).toEqual({ x: 10, y: 7 });
  hit();
  expect(mark.pos).toEqual({ x: 10, y: 7 });
  expect(hook.hp).toBe(hook.maxHp);
});

test.each(['post', 'friend', 'doorstop'])('a %s fouls the chain and the whiplash damages the Mudhook', (stop) => {
  const { hook, mark, hit, e, pip } = setup();
  if (stop === 'post') e.grid.at({ x: 7, y: 7 })!.blocked = true;
  if (stop === 'friend') pip.pos = { x: 7, y: 7 };
  if (stop === 'doorstop') mark.feats.add('doorstop');
  expect(hit().events.some(ev => ev.t === 'float' && ev.text === 'Chain jammed')).toBe(true);
  expect(mark.pos).toEqual({ x: stop === 'doorstop' ? 4 : 6, y: 7 });
  expect(pip.hp).toBe(pip.maxHp);
  expect(hook.maxHp - hook.hp).toBeGreaterThanOrEqual(2);
  expect(hook.maxHp - hook.hp).toBeLessThanOrEqual(12);
  expect(mark.hp).toBe(mark.maxHp - 1);
});

test('ending a short haul against the Mudhook itself or the side of its base does not snap the chain', () => {
  const { hook, mark, hit } = setup();
  mark.pos = { x: 14, y: 8 };
  hit();
  expect(mark.pos).toEqual({ x: 13, y: 7 });
  expect(hook.hp).toBe(hook.maxHp);
});

test('a jammed drum can finish the leader and end a fight', () => {
  const { hook, mark, hit, e } = setup();
  hook.hp = 1;
  mark.feats.add('doorstop');
  hit();
  expect(e.winner).toBe('party');
});

test('a drop interrupts the haul without jamming the drum on an empty square', () => {
  const { hook, mark, hit, e } = setup();
  e.grid.at({ x: 6, y: 7 })!.hazard = { name: 'pit', dice: '1d4', type: 'bludgeoning', dc: 36, falls: 'falls' };
  hit();
  expect(mark.pos).toEqual({ x: 5, y: 7 });
  expect(hook.hp).toBe(hook.maxHp);
});
