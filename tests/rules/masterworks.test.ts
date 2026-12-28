import { decide } from '../../src/rules/ai';
import { ferryChest, millChest, signalChest } from '../../src/story/relief-fund';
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

test('combat can never drain the three rescue chests, even on a fighting solo run', () => {
  const orders = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const w = maker(), rng = new SeededRng(i + 5);
    w.tale.level = 9;
    w.you.name = 'Driver ' + i;
    for (let j = 0; j < 50; j++) {
      const loot = spoils(rng, w.tale, w.party(), 5, false);
      if (!loot.drops.length) break;
      for (const id of loot.drops) w.openChest({ id, source: 'Battle' });
    }
    const found = [];
    for (const open of [ferryChest, millChest, signalChest]) {
      const gift = open(w)!;
      expect(gift).toBeDefined();
      expect(gift).toEqual(open(w));
      expect(gift.stamp).toBeTruthy();
      expect(quality(gift.id)).toBe('Masterwork');
      expect(w.tale.pack?.some(f => f.id === gift.id)).toBe(false);
      w.openChest(gift);
      found.push(gift.id);
      expect(validPack(w.tale)).toBe(true);
    }
    orders.add(found.join('-'));
  }
  expect(orders.size).toBeGreaterThan(3);
});

test('the clockwork kingfisher spoils reactions, costs one action, and lifts off next turn', () => {
  const c = hero('pip'), guard = foe('skeleton-guard'), dog = foe('wolf', 1);
  const e = arena([[c, 2, 2], [guard, 11, 2], [dog, 16, 2]]);
  BOONS.kingfisher!.grant(c);
  guard.reaction = true;
  const send = (id: string) => act(e, c, 'fly-kingfisher', { creatures: [id] });
  send(c.id); send(dog.id);
  e.grid.at({ x: 7, y: 2 })!.sight = true;
  send(guard.id);
  expect(c.turn.actions).toBe(3);
  e.grid.at({ x: 7, y: 2 })!.sight = false;
  const ac = e.ac(guard, c).total;
  expect(e.canReact(guard)).toBe(true);
  expect(send(guard.id).events).toContainEqual({ t: 'kingfisher', id: c.id, target: guard.id });
  expect(e.canReact(guard)).toBe(false);
  expect(e.ac(guard, c).total).toBe(ac - 2);
  expect(guard.effects.find(x => x.id === 'kingfisher')?.expires).toEqual({ when: 'start', who: c.id, turns: 1 });
  send(guard.id);
  expect(c.turn.actions).toBe(2);
});

test('the Storm Jar shows the second foe, skips friends, and rolls damage only once', () => {
  const c = hero('pip'), first = foe('wolf'), next = foe('wolf', 1), other = foe('wolf', 2), friend = hero('brannoch');
  const e = arena([[c, 2, 2], [first, 7, 2], [friend, 7, 3], [next, 7, 4], [other, 10, 2]],
    new LoadedDice([[2, 6], [3, 6], [5, 6]]));
  BOONS.stormjar!.grant(c);
  const tip = () => actionsFor(e, c).find(a => a.id === 'uncork-storm')!.effect!(first);
  expect(tip()).toContain(next.name);
  const hp = [first, next, other, friend].map(x => x.hp);
  const use = () => act(e, c, 'uncork-storm', { creatures: [first.id] });
  const cast = use();
  expect(cast.events).toContainEqual({ t: 'stormjar', id: c.id, targets: [first.id, next.id] });
  expect(c.turn.actions).toBe(1);
  expect([first, next, other, friend].map((x, i) => hp[i]! - x.hp)).toEqual([11, 5, 0, 0]);
  c.turn.actions = 3; use();
  expect(c.turn.actions).toBe(3);
});

test('the pilot pin lets the wearer wade and shelters them from fire and lightning without reducing better resistance', () => {
  const c = hero('pip');
  c.resist.fire = 11;
  BOONS.pilot!.grant(c);
  const e = arena([[c, 2, 2], [foe('wolf'), 9, 2]]);
  expect(e.soak(c, [{ type: 'fire', amount: 12 }, { type: 'electricity', amount: 12 }]).total).toBe(5);
  e.grid.at({ x: 3, y: 2 })!.difficult = 'water';
  expect(e.walks(c, 5).has('3,2')).toBe(true);
});

test('a hero will uncork a useful storm but will not send a second arc through a friend standing in water', () => {
  const c = hero('pip'), first = foe('wolf'), next = foe('wolf', 1), friend = hero('brannoch');
  const e = arena([[c, 1, 2], [first, 6, 2], [next, 9, 2], [friend, 10, 2]]);
  BOONS.stormjar!.grant(c);
  c.turn.actions = 2;
  expect(decide(e, c)).toMatchObject({ action: 'uncork-storm', target: { creatures: [first.id] } });
  for (const x of [first, next, friend]) e.grid.at(x.pos)!.difficult = 'water';
  expect(decide(e, c).action).not.toBe('uncork-storm');
});

test('a hero sends the bird ahead before crossing a guard’s reach', () => {
  const c = hero('pip'), guard = foe('skeleton-guard'), dog = foe('wolf', 1);
  const e = arena([[c, 2, 2], [dog, 8, 3], [guard, 8, 2]]);
  BOONS.kingfisher!.grant(c);
  guard.reaction = true;
  guard.feats.add('reactive-strike');
  const pick = decide(e, c);
  expect(pick).toMatchObject({ action: 'fly-kingfisher', target: { creatures: [guard.id] } });
  act(e, c, pick.action, pick.target);
  expect(decide(e, c).action).not.toBe('fly-kingfisher');
});
