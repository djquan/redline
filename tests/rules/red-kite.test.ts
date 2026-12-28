import { expect, test } from 'vitest';
import { condition } from '../../src/rules/creature';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { arena, drive, foe, hero } from './harness';

test('the kite only reels in a target on a damaging towline hit and cannot pull through cover or a bystander', () => {
  const k = foe('red-kite'), c = hero('maren'), other = hero('pip');
  const e = arena([[k, 11, 8], [c, 5, 8], [other, 8, 8]]);
  const line = k.attacks.find(a => a.onHit === 'reel')!;
  expect(line.range).toBe(40);
  expect(RUN_FOES.some(m => m.id === 'red-kite')).toBe(false);
  expect(e.soak(k, [{ type: 'fire', amount: 1 }]).total).toBe(6);
  const hit = (damage = 1) => drive(e.land(k, line, c, [{ type: line.type, amount: damage }], false));
  hit(0);
  expect(c.pos).toEqual({ x: 5, y: 8 });
  hit();
  expect(c.pos).toEqual({ x: 6, y: 8 });
  const wall = e.grid.at({ x: 7, y: 8 })!;
  wall.blocked = true;
  hit();
  expect(c.pos).toEqual({ x: 6, y: 8 });
  wall.blocked = false;
  c.feats.add('doorstop');
  hit();
  expect(c.pos).toEqual({ x: 6, y: 8 });
  c.feats.delete('doorstop');
  hit(); hit();
  expect(c.pos).toEqual({ x: 7, y: 8 });
  expect(other.pos).toEqual({ x: 8, y: 8 });
});

test.each(['away', 'toward'] as const)('the plunge and its preview agree on a diagonal %s from the kite', direction => {
  const k = foe('red-kite'), c = hero('maren');
  const e = arena([[k, 9, 5], [c, 5, 9]]);
  const edge = { ...c.pos }, to = direction === 'toward' ? { x: 6, y: 8 } : { x: 4, y: 10 };
  const hazard = { name: 'an opening', falls: 'falls through the opening', type: 'bludgeoning', dice: '1d4', dc: 40, flat: true } as const;
  e.grid.at(to)!.hazard = hazard;
  expect(e.shoved(k, c, 5, direction)).toEqual({ path: [edge], hazard });
  const events = drive(e.push(k, c, 5, direction)).events;
  expect(events.find(ev => ev.t === 'plunge')).toMatchObject({ to, edge });
  expect(condition(c, 'prone')).toBe(1);
  expect(c.pos).toEqual(edge);
});
