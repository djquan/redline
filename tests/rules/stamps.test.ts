import { expect, test } from 'vitest';
import { SeededRng } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';
import { isStamp, STAMPS, type Stamp, validStamps } from '../../src/rules/stamps';
import { FINDS } from '../../src/rules/boons';
import { RECEIPTS, TRACES } from '../../src/story/receipts';
import { equip, gear, lostSet, replacements, returnValue, spoils, storyItems, validPack, validSpoils } from '../../src/story/pack';
import { newTale, World } from '../../src/story/world';
import { rider } from '../../src/game/run';
import type { Creature } from '../../src/rules/creature';

const a = { ...PREMADES[0]!, id: 'you' }, b = PREMADES[1]!;
const measure = (c: Creature) => [c.hp, c.maxHp, c.initiative, c.speed, c.saves.will, c.skills.stealth, c.items['alchemists-fire'] ?? 0, c.items['healing-potion'] ?? 0];
for (const stamp of Object.keys(STAMPS).filter(isStamp)) test(stamp + ' travels with the find and matches the character sheet in a fight', () => {
  const tale = newTale(a);
  tale.pack = [{ id: 'vest', source: 'Battle', stamp }, { id: 'badge', source: 'Battle' }];
  expect(equip(tale, a, 'vest')).toBe(true);
  const base = measure(rider({ build: a, state: {}, boons: ['vest'] }));
  const { c, worn, stamps } = gear(tale, a);
  expect(measure(c)).not.toEqual(base);
  expect(measure(rider({ build: a, state: {}, boons: worn, stamps }))).toEqual(measure(c));
  expect(equip(tale, b, 'vest')).toBe(true);
  expect(gear(tale, a).stamps).toEqual({});
  expect(gear(tale, b).stamps).toEqual({ vest: stamp });
  expect(equip(tale, b, 'vest')).toBe(true);
  expect(gear(tale, b).stamps).toEqual({});
  expect(measure(gear(tale, b).c)).toEqual(measure(rider({ build: b, state: {}, boons: [] })));
});

test('chest stamps wait for the lid, battle stamps are optional, and reloads replay the draw', () => {
  const kinds = new Set<Stamp>();
  let marked = 0;
  for (let seed = 100; seed < 300; seed++) {
    const w = new World(newTale(a));
    const draw = () => spoils(new SeededRng(seed), w.tale, [a, b], 1, true);
    const loot = draw();
    expect(draw()).toEqual(loot);
    expect(validSpoils(loot)).toBe(true);
    const stamp = loot.stamps![loot.chest!]!;
    expect(isStamp(stamp)).toBe(true);
    kinds.add(stamp);
    const drop = loot.stamps![loot.drops[0]!];
    if (drop) { marked++; expect(stamp).not.toBe(drop); }
    w.afterFight({ loot, falls: 0, defeated: 1, fallen: [], living: 0 });
    expect(w.tale.pack).toHaveLength(1);
    expect(w.tale.pack![0]!.stamp).toBe(drop);
    expect(w.openChest()?.text).toContain(STAMPS[stamp].text);
    expect(w.tale.pack![1]!.stamp).toBe(stamp);
    expect(w.openChest()).toBeUndefined();
    expect(validPack(w.tale)).toBe(true);
  }
  expect(kinds.size).toBe(Object.keys(STAMPS).length);
  expect(marked).toBeGreaterThan(40);
  expect(marked).toBeLessThan(100);
});

test('old items stay plain and stamps can only modify an actual piece of loot', () => {
  expect(validSpoils({ drops: ['vest'] })).toBe(true);
  expect(validStamps(undefined, [])).toBe(true);
  expect(validSpoils({ drops: ['vest'], stamps: { badge: 'dawn' } })).toBe(false);
  for (const bad of ['constructor', '__proto__', '', 'vest']) {
    const stamp = bad as Stamp;
    expect(validPack({ ...newTale(a), pack: [{ id: 'vest', source: 'Battle', stamp }] })).toBe(false);
    expect(validSpoils({ drops: ['vest'], stamps: { vest: stamp } })).toBe(false);
  }
});

test('every shared find has an owner and returned items stay out of later chests and drops', () => {
  const w = new World(newTale(a));
  const ids = FINDS.filter(id => id !== 'boots');
  expect(Object.keys(RECEIPTS).sort()).toEqual([...ids].sort());
  expect(Object.keys(TRACES).sort()).toEqual([...ids].sort());
  expect(new Set(Object.values(TRACES)).size).toBe(ids.length);
  for (const id of ids) expect(TRACES[id]).not.toBe(RECEIPTS[id]);
  expect(new Set(Object.values(RECEIPTS)).size).toBe(ids.length);
  for (const id of ids) {
    w.flag('returned-' + id);
    const item = { id, source: 'Battle' } as const;
    expect(returnValue({ ...item, stamp: 'hush' })).toBe(returnValue(item) + 4);
  }
  expect(storyItems(w.tale)).toHaveLength(ids.length);
  expect(spoils(new SeededRng(37), w.tale, [a, b], 6, true)).toEqual({ drops: [] });
});

test('a full pack offers only real swaps and leaves both heroes alone until one is chosen', () => {
  const t = newTale(a);
  t.pack = [{ id: 'vest', source: 'Battle', stamp: 'porter' }, { id: 'badge', source: 'Battle' }, { id: 'lantern', source: 'Battle' }];
  t.equipped = { vest: a.id, badge: a.id, lantern: b.id };
  const before = structuredClone(t);
  const choices = replacements(t, a, 'lantern');
  expect(choices.map(x => x.out.id)).toEqual(['vest', 'badge']);
  expect(replacements(t, b, 'vest')).toEqual([]);
  expect(replacements(t, a, 'vest')).toEqual([]);
  expect(replacements(t, a, 'boots')).toEqual([]);
  expect(t).toEqual(before);
  const preview = { ...t, equipped: choices[0]!.equipped };
  expect(gear(preview, a).c.maxHp).toBe(gear(t, a).c.maxHp - 9);
  expect(gear(preview, b).worn).toEqual([]);
  expect(gear(preview, a).sets.map(s => s.name)).toEqual(['Night Watch']);
  expect(gear({ ...t, equipped: choices[1]!.equipped }, a).sets).toEqual([]);
  expect(t).toEqual(before);
});

test('removing a worn item only breaks its pair when no other pieces keep the bonus', () => {
  const t = newTale(a);
  t.pack = [{ id: 'token', source: 'Battle' }, { id: 'scratcher', source: 'Crypt chest' }];
  t.equipped = { token: 'you' };
  expect(lostSet(gear(t, a), 'token')).toBeUndefined();
  t.equipped.scratcher = 'you';
  expect(lostSet(gear(t, a), 'token')?.name).toBe('Last Chance');
  t.finds.you = ['half-ticket'];
  expect(lostSet(gear(t, a), 'token')).toBeUndefined();
  t.finds.you = ['token'];
  expect(lostSet(gear(t, a), 'token')).toBeUndefined();
  expect(lostSet(gear(t, a), 'scratcher')?.name).toBe('Last Chance');
});

test('a single trade previews two new sets and moves both stamps without changing the save', () => {
  const t = newTale(a);
  t.pack = [{ id: 'token', source: 'Battle', stamp: 'porter' }, { id: 'badge', source: 'Battle' },
    { id: 'deadman', source: 'Battle' }, { id: 'lantern', source: 'Battle', stamp: 'dawn' }];
  t.equipped = { token: a.id, badge: a.id, deadman: b.id, lantern: b.id };
  const before = structuredClone(t);
  const trades = replacements(t, a, 'lantern', b);
  const swap = trades.find(choice => choice.out.id === 'token')!;
  expect(swap.trade?.both).toBe(true);
  expect(trades.find(choice => choice.out.id === 'badge')!.trade?.both).toBe(false);
  expect(swap.equipped.token).toBeUndefined();
  const after = { ...t, equipped: swap.trade!.equipped };
  expect(gear(after, a).sets.map(s => s.name)).toEqual(['Night Watch']);
  expect(gear(after, b).sets.map(s => s.name)).toEqual(['Last Chance']);
  expect(gear(after, a).stamps).toEqual({ lantern: 'dawn' });
  expect(gear(after, b).stamps).toEqual({ token: 'porter' });
  expect(t).toEqual(before);
});

test('trades require a real owner who can use the outgoing piece, even with a full pack', () => {
  const t = newTale(a);
  t.pack = ['token', 'badge', 'lantern'].map(id => ({ id, source: 'Battle' }));
  t.equipped = { token: a.id, badge: a.id };
  expect(replacements(t, a, 'lantern', b).every(x => !x.trade)).toBe(true);
  t.equipped.lantern = b.id;
  expect(replacements(t, a, 'lantern', a).every(x => !x.trade)).toBe(true);
  t.finds[b.id] = ['token'];
  expect(replacements(t, a, 'lantern', b).map(x => !!x.trade)).toEqual([false, true]);
});

test('the noncaster giving up a vest can take a badge but never a spell DC upgrade', () => {
  const mage = PREMADES.find(p => p.cls === 'wizard')!;
  const t = newTale(a);
  t.pack = ['transfer', 'badge', 'vest'].map(id => ({ id, source: 'Battle' }));
  t.equipped = { transfer: mage.id, badge: mage.id, vest: a.id };
  expect(replacements(t, mage, 'vest', a).map(x => !!x.trade)).toEqual([false, true]);
});
