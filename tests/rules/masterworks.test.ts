import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { BOONS, FINDS } from '../../src/rules/boons';
import { SeededRng } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';
import { setOf } from '../../src/rules/sets';
import { fresh, importSave } from '../../src/game/saved';
import { rider } from '../../src/game/run';
import { equip, gear, quality, returnValue, spoils, validPack, validSpoils } from '../../src/story/pack';
import { World, newTale } from '../../src/story/world';
import { act, arena, drive, foe, hero, LoadedDice } from './harness';

const maker = () => new World(newTale({ ...PREMADES[0]!, id: 'you' }));
const previous = FINDS.filter(id => id !== 'boots').map(id => ({ id, source: 'Battle' as const }));

test('the first rarities arrive at five without changing the ride or the first adventure', () => {
  const w = maker();
  w.tale.pack = previous.slice();
  w.tale.level = 4;
  const draw = () => spoils(new SeededRng(12), w.tale, w.party(), 1, false);
  expect(draw()).toEqual({ drops: [] });
  w.tale.level = 5;
  const loot = draw();
  expect(loot).toEqual(draw());
  expect(loot.drops).toHaveLength(1);
  const id = loot.drops[0]!;
  expect(['glasshouse', 'mitt']).toContain(id);
  expect(quality(id)).toBe('Masterwork');
  expect(FINDS).not.toContain(id);
  expect(loot.stamps?.[id]).toBeTruthy();
  expect(validSpoils(loot)).toBe(true);
  expect(setOf(id)).toBeDefined();
  w.flag('returned-' + id);
  expect(draw().drops).not.toContain(id);
});

for (const id of ['glasshouse', 'mitt']) test(id + ' is transferable, stamped and saved with the same effect in battle', () => {
  const w = maker();
  w.tale.level = 5;
  const find = { id, source: 'Battle', stamp: 'porter' } as const;
  expect(returnValue(find)).toBe(20);
  w.tale.pack = [...previous, find];
  const b = w.grown(w.you);
  expect(equip(w.tale, b, id)).toBe(true);
  expect(validPack(w.tale)).toBe(true);
  const save = fresh();
  save.tale = w.tale;
  save.trail.tale = structuredClone(w.tale);
  const { c, worn, stamps } = gear(importSave(JSON.stringify(save)).tale!, b);
  expect(worn).toEqual([id]);
  const start = rider({ build: b, state: {}, boons: worn, stamps });
  expect(c.feats.has(id)).toBe(true);
  expect(start.feats).toEqual(c.feats);
  expect(start.items).toEqual(c.items);
  expect(start.maxHp).toBe(c.maxHp);
});

test('the Fielder’s Mitt catches the first enemy ranged Strike, including its riders, but no more', () => {
  const f = hero('pip'), w = hero('maren'), hook = foe('mudhook');
  const e = arena([[f, 2, 3], [w, 2, 4], [hook, 6, 3]]);
  BOONS.mitt!.grant(f);
  const missile = hook.attacks.find(a => !a.melee)!;
  const parts = [{ type: 'piercing' as const, amount: 4 }];
  const hit = () => drive(e.land(hook, missile, f, parts, false));
  expect(drive(e.land(w, missile, f, parts, false)).result).toBe(4);
  expect(drive(e.land(hook, hook.attacks.find(a => a.melee)!, f, parts, false)).result).toBe(4);
  expect(hit().result).toBe(0);
  expect(f.pos).toEqual({ x: 2, y: 3 });
  expect(f.used.has('mitt')).toBe(true);
  expect(hit().result).toBe(4);
});

test('one potion waters the Pocket Greenhouse around the recipient, even if the drinker was down', () => {
  const c = hero('pip'), friend = hero('maren'), near = hero('grukka'), far = hero('brannoch'), wolf = foe('wolf');
  const e = arena([[c, 4, 4], [friend, 5, 4], [near, 7, 4], [far, 8, 4], [wolf, 5, 5]], new LoadedDice([[2, 8], [3, 8]]));
  c.items = { 'healing-potion': 1 };
  BOONS.glasshouse!.grant(c);
  expect(c.items['healing-potion']).toBe(2);
  const drink = () => act(e, c, 'item:healing-potion', { creatures: [friend.id] });
  c.hp = near.hp = far.hp = wolf.hp = 1;
  friend.hp = 0; friend.dying = 1;
  const benefit = () => actionsFor(e, c).find(a => a.id === 'item:healing-potion')!.desc;
  expect(benefit()).toContain('Greenhouse');
  drink();
  expect([c.hp, friend.hp, near.hp, far.hp, wolf.hp]).toEqual([9, 10, 9, 1, 1]);
  expect(benefit()).not.toContain('Greenhouse');
  drink();
  expect([c.hp, friend.hp, near.hp, far.hp, wolf.hp]).toEqual([9, 13, 9, 1, 1]);
});
