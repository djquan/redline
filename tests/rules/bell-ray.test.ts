import { expect, test } from 'vitest';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { arena, drive, foe, hero } from './harness';

test('bell ray discharge crosses 15 feet of water once and skips dry boots and other rays', () => {
  const ray = foe('bell-ray'), a = hero('maren'), b = hero('brannoch'), dry = hero('pip'), far = hero('grukka');
  const e = arena([[ray, 3, 5], [a, 5, 5], [b, 8, 5], [dry, 6, 5], [far, 9, 5]]);
  const discharge = ray.attacks.find(x => x.name === 'Discharge')!;
  expect(RUN_FOES.some(m => m.id === 'bell-ray')).toBe(false);
  expect(discharge.range).toBe(35);
  expect(discharge.type).toBe('electricity');
  for (const c of [ray, a, b, far]) e.grid.at(c.pos)!.difficult = 'water';
  const hit = (c: typeof a) => drive(e.land(ray, discharge, c, [{ type: discharge.type, amount: 9 }], false));
  const { events } = hit(a);
  expect(events.filter(ev => ev.t === 'spread')).toHaveLength(1);
  expect([a, b, far, dry, ray].map(c => c.maxHp - c.hp)).toEqual([9, 4, 0, 0, 0]);
  expect(hit(dry).events.some(ev => ev.t === 'spread')).toBe(false);
  expect(e.soak(ray, [{ type: 'piercing', amount: 2 }]).total).toBe(6);
});

test('the Night Shift can light an oil spill with either attack and cannot burn itself', () => {
  for (const attack of foe('night-shift').attacks) {
    const stove = foe('night-shift'), m = hero('maren');
    const e = arena([[stove, 6, 5], [m, 5, 5]]);
    e.slicken([stove.pos, m.pos], 15, 'oil');
    const parts = [attack, ...(attack.extra ?? [])].map(a => ({ amount: 1, type: a.type }));
    drive(e.land(stove, attack, m, parts, false));
    expect(e.burning(m)).toBe(true);
    expect(stove.hp).toBe(stove.maxHp);
    expect(e.soak(stove, [{ type: 'cold', amount: 1 }]).total).toBe(7);
  }
  expect(RUN_FOES.some(m => m.id === 'night-shift')).toBe(false);
});
