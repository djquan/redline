import { expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { actionsFor } from '../../src/rules/actions';
import { toCreature, type Build } from '../../src/rules/character';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, foe, LoadedDice } from './harness';

const trained = (id: string, extra: Partial<Build> = {}) =>
  toCreature({ ...PREMADES.find(b => b.id === id)!, level: 5, ...extra });

function duel(extra: Partial<Build> = {}, hit = 12) {
  const c = trained('maren', extra), guard = foe('orc-veteran');
  guard.maxHp = guard.hp = 120;
  const e = arena([[c, 5, 5], [guard, 6, 5]], new LoadedDice([d20(hit), [3, 8], [3, 8], d20(5), [2, 6]]));
  const drive = () => actionsFor(e, c).find(a => a.id === 'drive-back');
  const use = () => act(e, c, 'drive-back', { creatures: [guard.id] });
  return { c, guard, e, drive, use };
}

test('Drive Back arrives with the fifth level, previews the push and spends one attack even on a miss', () => {
  expect(duel({ level: 4 }).drive()).toBeUndefined();
  const { c, guard, drive, use } = duel();
  expect(drive()?.destination?.(guard)).toEqual({ x: 8, y: 5 });
  expect(drive()?.preview?.(guard).also).toContain('10 feet');
  expect(guard.pos).toEqual({ x: 6, y: 5 });
  use();
  expect(c.turn).toMatchObject({ actions: 2, attacks: 1 });
  expect(guard.pos).toEqual({ x: 8, y: 5 });
  expect(condition(guard, 'prone')).toBe(0);
  expect(drive()?.blocked).toMatch(/Used/);
  const miss = duel({}, 1);
  miss.use();
  expect(miss.guard.hp).toBe(120);
  expect(miss.guard.pos.x).toBe(6);
  expect(miss.drive()?.blocked).toMatch(/Used/);
});

test('a wall trips the target, a drop uses its own save, and a braced target stands firm', () => {
  const wall = duel();
  wall.e.grid.at({ x: 8, y: 5 })!.blocked = true;
  expect(wall.drive()?.preview?.(wall.guard).also).toContain('prone');
  wall.use();
  expect(wall.guard.pos.x).toBe(7);
  expect(condition(wall.guard, 'prone')).toBe(1);
  const edge = duel();
  edge.e.grid.at({ x: 7, y: 5 })!.hazard = { name: 'the alley', dice: '1d6', type: 'bludgeoning', dc: 17, falls: 'falls' };
  expect(edge.drive()?.preview?.(edge.guard).also).toContain('the alley');
  expect(edge.use().events).toContainEqual(expect.objectContaining({ t: 'plunge', id: edge.guard.id }));
  const braced = duel();
  braced.guard.feats.add('doorstop');
  expect(braced.drive()?.preview?.(braced.guard).also).toContain('Braced');
  braced.use();
  expect(condition(braced.guard, 'prone')).toBe(0);
  expect(braced.guard.pos.x).toBe(6);
});

test('a ranged fighter can drive someone back with a loaded crossbow', () => {
  const { c, guard, drive, use } = duel({ hands: { main: 'crossbow' } });
  guard.pos.x = 10;
  expect(drive()?.provokes).toBe(true);
  const bolt = drive()!.attack!;
  c.loaded[bolt.id] = false;
  expect(drive()?.blocked).toMatch(/loaded/);
  c.loaded[bolt.id] = true;
  use();
  expect(guard.pos.x).toBe(12);
  expect(c.loaded[bolt.id]).toBe(false);
});

test('the fighter saves Drive Back for a collision rather than breaking contact for no gain', () => {
  const { c, guard, e } = duel();
  expect(decide(e, c).action).not.toBe('drive-back');
  e.grid.at({ x: 8, y: 5 })!.blocked = true;
  expect(decide(e, c)).toEqual({ action: 'drive-back', target: { creatures: [guard.id] } });
});
