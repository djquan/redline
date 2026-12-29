import { expect, test } from 'vitest';
import { suggest } from '../../src/story/outfit';
import { SeededRng } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';
import { World, newTale, buildOf } from '../../src/story/world';
import { SHARED_FINDS, equip, gear, spoils, storyItems, supplies, validPack, whistleForMilo } from '../../src/story/pack';
import { validEntry } from '../../src/game/saved';
import { rider } from '../../src/game/run';

const start = () => new World(newTale({ ...PREMADES[0]!, id: 'you' }));
test('a Warden’s flask stacks with First aid once and stays when that find is stowed', () => {
  const w = start();
  w.tale.pack = [{ id: 'vest', stamp: 'aid', source: 'Battle' }];
  const potions = () => supplies(w.tale, gear(w.tale, w.you).c)['healing-potion'];
  expect(potions()).toBe(1);
  w.flag('flasks');
  expect(potions()).toBe(2);
  equip(w.tale, w.you, 'vest');
  const { c } = gear(w.tale, w.you);
  expect(supplies(w.tale, c)['healing-potion']).toBe(3);
  expect(c.items['healing-potion']).toBe(2);
  equip(w.tale, w.you, 'vest');
  expect(potions()).toBe(2);
});

test('the whistle is a physical keepsake until the moment it changes hands', () => {
  const w = start();
  w.flag('tern-knock');
  expect(storyItems(w.tale)).toEqual([]);
  w.flag('watch-whistle');
  expect(storyItems(w.tale)).toEqual([expect.objectContaining({ name: 'Coyle’s watch whistle' })]);
  w.flag('watch-returned');
  expect(storyItems(w.tale)).toEqual([]);
});
test('a win and a chest draw different usable rewards and replay the recorded finds exactly once', () => {
  const w = start();
  const draw = (seed: number) => spoils(new SeededRng(seed), w.tale, w.party(), 3, true);
  const first = draw(24);
  expect(draw(24)).toEqual(first);
  expect(new Set(Array.from({ length: 30 }, (_, i) => draw(i).chest)).size).toBeGreaterThan(4);
  expect(first.drops.length).toBeGreaterThan(0);
  expect(first.chest).toBeTruthy();
  expect(first.drops).not.toContain(first.chest);
  for (const world of [w, start()]) {
    world.afterFight({ loot: { ...first, scene: 'ruin' }, falls: 0, defeated: 3, fallen: [], living: 0 });
    expect(world.tale.pack?.every(f => f.scene === 'ruin')).toBe(true);
    expect(world.tale.pack?.map(f => f.id)).toEqual(first.drops);
    expect(world.openChest()).toBeTruthy();
    expect(world.openChest()).toBeUndefined();
    expect(world.tale.pack).toEqual(w.tale.pack);
    expect(world.tale.silver).toBe(9);
  }
  expect(spoils(new SeededRng(24), w.tale, w.party(), 0, false).drops).toEqual([]);
  expect(draw(24).drops.every(id => !w.tale.pack!.some(f => f.id === id))).toBe(true);
});

test('the fare chest records its own origin and its claim slip only reveals what you know', () => {
  const w = start();
  w.afterFight({ loot: { drops: ['vest'], chest: 'token', scene: 'crypt' }, falls: 0, defeated: 1, fallen: [], living: 0 });
  expect(w.openChest()).toBeTruthy();
  expect(w.openChest()).toBeUndefined();
  expect(w.tale.pack).toEqual([{ id: 'vest', source: 'Battle', scene: 'crypt' }, { id: 'token', source: 'Crypt chest' }]);
  expect(validPack(w.tale)).toBe(true);
  expect(storyItems(w.tale)).toEqual([]);
  w.flag('claim-slip');
  expect(storyItems(w.tale)[0]!.text).toContain('Drawer W');
  expect(storyItems(w.tale)[0]!.text).not.toContain('Whitlock');
  w.flag('claim-matched');
  expect(storyItems(w.tale)[0]!.text).toContain('Carol Whitlock');
  w.flag('minute-returned');
  expect(storyItems(w.tale)[0]!.text).toContain('returned');
});

test('stowing and transferring finds changes the next fight without duplicating or stacking them', () => {
  const w = start(), b = w.you, other = buildOf('maren');
  w.join('maren');
  w.tale.pack = ['vest', 'badge', 'token'].map(id => ({ id, source: 'Battle' }));
  const before = gear(w.tale, b).c.maxHp;
  expect(equip(w.tale, b, 'spark')).toBe(false);
  expect(equip(w.tale, b, 'vest')).toBe(true);
  expect(equip(w.tale, b, 'badge')).toBe(true);
  expect(equip(w.tale, b, 'token')).toBe(false);
  const { c, worn } = gear(w.tale, b);
  expect(c.maxHp).toBe(before + 6);
  expect(rider({ build: b, state: {}, boons: worn }).maxHp).toBe(c.maxHp);
  expect(equip(w.tale, other, 'vest')).toBe(true);
  expect(gear(w.tale, b).c.maxHp).toBe(before);
  expect(gear(w.tale, other).worn).toEqual(['vest']);
  expect(equip(w.tale, other, 'vest')).toBe(true);
  expect(gear(w.tale, other).worn).toEqual([]);
});

test('legacy saves work and invalid loot never enters the journal or pack', () => {
  const w = start();
  expect(validPack(w.tale)).toBe(true);
  const fight = { k: 'fight', falls: 0, fallen: [], living: 0, defeated: 2 } as const;
  expect(validEntry({ ...fight, fallen: [], loot: { drops: ['vest'], scene: 'missing' } })).toBe(false);
  expect(validPack({ ...w.tale, pack: [{ id: 'vest', source: 'Battle', scene: 'missing' }] })).toBe(false);
  for (const drops of [['token', 'token'], ['__proto__'], ['boots'], ['reins']]) {
    expect(validEntry({ ...fight, fallen: [], loot: { drops } })).toBe(false);
    expect(validPack({ ...w.tale, pack: drops.map(id => ({ id, source: 'Battle' })) })).toBe(false);
  }
});

test('the glass, the keys and the badge only reveal what the party has learned', () => {
  const w = start();
  expect(storyItems(w.tale)).toEqual([]);
  w.flag('phone');
  expect(storyItems(w.tale)[0]?.name).toContain('Black glass');
  expect(JSON.stringify(storyItems(w.tale))).not.toMatch(/Marcus|Denise/);
  w.flag('marcus'); w.flag('badge');
  expect(storyItems(w.tale).map(i => i.name)).toEqual(['Denise’s phone', 'Tin relief badge']);
  w.flag('badge-used'); w.flag('keys');
  expect(storyItems(w.tale).find(i => i.name === 'Tin relief badge')?.text).toContain('pinned');
  w.flag('motorman-badge');
  expect(storyItems(w.tale).map(i => i.name)).toEqual(['Denise’s phone', 'The Tollkeeper’s keys']);
  expect(w.tale.pack).toBeUndefined();
});

test('only paper the party is carrying appears in the pack', () => {
  const w = start();
  w.tale.letter = { id: 'seated', to: 'Tam Ashby' };
  expect(storyItems(w.tale)).toHaveLength(1);
  expect(storyItems(w.tale)[0]?.name).toContain('Tam Ashby');
  w.flag('ticket'); w.flag('thornwood-chest');
  expect(storyItems(w.tale).map(i => i.text).join(' ')).toMatch(/DON’T FALL ASLEEP/);
  expect(storyItems(w.tale).map(i => i.text).join(' ')).toContain('bell rings twice');
  expect(w.tale.pack).toBeUndefined();
});

test('the bakery key remembers the arrangement and gives way to the final key', () => {
  const w = start();
  const key = () => storyItems(w.tale).find(i => i.name === 'Bell Street key');
  expect(key()).toBeUndefined();
  w.flag('bell-partner');
  expect(key()?.text).toContain('oven');
  w.flag('bell-paid');
  expect(key()?.text).toContain('15 silver');
  w.flag('bell-back-stair');
  expect(key()).toBeUndefined();
});

test('a personal keepsake frees the shared copy for another hero without stacking', () => {
  const w = start();
  w.join('brannoch');
  const b = buildOf('brannoch');
  w.tale.pack = ['vest', 'badge', 'token'].map(id => ({ id, source: 'Battle' }));
  expect(equip(w.tale, b, 'vest')).toBe(true);
  expect(equip(w.tale, b, 'badge')).toBe(true);
  const hp = gear(w.tale, b).c.maxHp;
  w.find(b.id, 'vest', 'Safety Vest');
  expect(gear(w.tale, b).c.maxHp).toBe(hp);
  expect(w.tale.equipped).toEqual({ badge: b.id });
  expect(w.hear()).toContain('Safety Vest returned to the pack.');
  expect(equip(w.tale, b, 'token')).toBe(true);
  expect(equip(w.tale, w.you, 'vest')).toBe(true);
});

test('narrating the morning finds keeps them in the journal without giving away the next line', () => {
  const w = start();
  w.join('brannoch');
  const b = buildOf('brannoch');
  w.tale.pack = [{ id: 'vest', source: 'Battle' }];
  expect(equip(w.tale, b, 'vest')).toBe(true);
  w.hear();
  w.earn(5);
  w.find(b.id, 'vest', 'Safety Vest', 'narrated');
  expect(w.hear()).toEqual(['You gain 5 silver.', 'Safety Vest returned to the pack.']);
  expect(w.recent).toContain(b.name + ': Safety Vest.');
  expect(w.tale.finds[b.id]).toEqual(['vest']);
  expect(w.tale.equipped).toEqual({});
});

test('learning a skill that gear supplied returns the item and frees the slot', () => {
  const w = start();
  w.tale.pack = [{ id: 'maul', source: 'Battle' }];
  expect(equip(w.tale, w.you, 'maul')).toBe(true);
  expect(w.offers(w.you).map(t => t.id)).toContain('vicious-swing');
  w.grow({ [w.you.id]: 'vicious-swing' });
  expect(w.tale.equipped).toEqual({});
  expect(w.hear()).toContain('Third Rail Spike returned to the pack.');
  expect(equip(w.tale, w.grown(w.you), 'maul')).toBe(false);
});

test('saved assignments must name a real hero, even before the chapter awards their find', () => {
  const w = start();
  expect(validPack({ ...w.tale, equipped: { vest: 'stranger' } })).toBe(false);
  expect(validPack({ ...w.tale, equipped: { vest: 'pip', badge: w.you.id } })).toBe(true);
});

test.each(['gone', 'dead'] as const)('a companion who is %s leaves shared finds with the party', how => {
  const w = start();
  w.join('maren');
  w.tale.pack = [{ id: 'vest', source: 'Battle' }];
  expect(equip(w.tale, buildOf('maren'), 'vest')).toBe(true);
  w.part('maren', how);
  expect(w.tale.equipped).toEqual({});
  expect(w.hear()).toContain('Safety Vest returned to the pack.');
  expect(equip(w.tale, w.you, 'vest')).toBe(true);
});

test('Biscuit’s memento replaces the lost collar without using a gear slot', () => {
  const w = start();
  w.flag('red-collar');
  expect(storyItems(w.tale).map(i => i.icon)).toEqual(['collar']);
  w.unflag('red-collar');
  for (const [flag, art] of [['biscuit-print', 'paw'], ['biscuit-picture', 'portrait']] as const) {
    w.flag(flag);
    expect(storyItems(w.tale).map(i => i.icon)).toEqual([art]);
    expect(w.tale.pack ?? []).toEqual([]);
    w.unflag(flag);
  }
});

test('outfitting the field party respects owners, proficiencies and complete sets', () => {
  const w = start();
  w.join('brannoch'); w.join('pip'); w.join('grukka'); w.join('ilyrene');
  w.tale.equipped = { coat: 'you', token: 'ilyrene', vest: 'pip', badge: 'pip' };
  w.tale.pack = ['vest', 'token', 'coat', 'badge', 'transfer', 'umbrella', 'shoulder'].map(id => ({ id, source: 'Battle' }));
  const original = structuredClone(w.tale);
  const plan = suggest(w.tale, w.party());
  expect(w.tale).toEqual(original);
  const owner = (id: string) => plan.find(p => p.items.some(f => f.id === id))?.hero.id;
  expect(owner('transfer')).toBe('brannoch');
  expect(owner('shoulder')).toBe('you');
  for (const item of Object.keys(original.equipped!)) expect(owner(item)).toBeUndefined();
  expect(plan.map(s => s.hero.id)).not.toContain('ilyrene');
  expect(plan.map(s => s.hero.id)).not.toContain('pip');
});

test('a stamped find gets the last free slot and a hero never gets two copies of a keepsake', () => {
  const w = start();
  w.tale.equipped = { vest: 'you' };
  w.tale.finds.you = ['token'];
  w.tale.pack = [{ id: 'vest', source: 'Battle' }, { id: 'token', source: 'Battle' },
    { id: 'spark', source: 'Battle' }, { id: 'badge', stamp: 'aid', source: 'Battle' }];
  expect(suggest(w.tale, w.party())[0]?.items.map(f => f.id)).toEqual(['badge']);
  expect(equip(w.tale, w.you, 'badge')).toBe(true);
  expect(suggest(w.tale, w.party())).toEqual([]);
});

test('every proposed find can be equipped and a second pass leaves a filled party alone', () => {
  for (const you of PREMADES) {
    const w = new World(newTale({ ...you, id: 'you' }));
    w.join('maren'); w.join('pip'); w.join('ilyrene');
    w.tale.pack = SHARED_FINDS.map(id => ({ id, source: 'Battle' }));
    const plan = suggest(w.tale, w.party());
    expect(plan).toHaveLength(4);
    for (const { hero, items } of plan) {
      expect(items).toHaveLength(2);
      for (const item of items) expect(equip(w.tale, hero, item.id)).toBe(true);
      expect(gear(w.tale, hero).worn.sort()).toEqual(items.map(f => f.id).sort());
    }
    expect(validPack(w.tale)).toBe(true);
    expect(suggest(w.tale, w.party())).toEqual([]);
  }
});

test('loot notices carry the actual roll, keeping the wrapped find hidden until the lid opens', () => {
  const w = start();
  w.afterFight({ falls: 0, defeated: 2, living: 1, fallen: [], loot: {
    drops: ['vest', 'spark'], chest: 'maul', stamps: { spark: 'hush', maul: 'dawn' }, scene: 'ruin',
  } });
  const news = w.notices();
  expect(news).toEqual([
    { kind: 'battle', text: 'Battle loot · +6 silver' },
    { kind: 'find', item: { id: 'vest', source: 'Battle', scene: 'ruin' }, text: expect.stringContaining('Safety Vest') },
    { kind: 'find', item: { id: 'spark', stamp: 'hush', source: 'Battle', scene: 'ruin' }, text: expect.stringContaining('Quiet car') },
  ]);
  expect(w.hear()).toEqual([]);
  expect(w.recent).toEqual(news);
  w.openChest();
  const parcel = w.notices();
  expect(parcel).toEqual([{ kind: 'find', item: { id: 'maul', source: 'Thornwood chest', stamp: 'dawn' }, text: expect.stringContaining('First train') }]);
  expect(w.recent).toEqual([...news.slice(1), ...parcel]);
  w.openChest();
  expect(w.notices()).toEqual([]);
});

test('the Station Master’s Whistle or its receipt lets Biscuit sign Milo’s drawing', () => {
  const w = start();
  expect(whistleForMilo(w)).toBeUndefined();
  w.tale.pack = [{ id: 'whistle', source: 'Battle' }];
  expect(whistleForMilo(w)).toBe('whistle');
  w.tale.pack = [];
  w.tale.finds.maren = ['whistle'];
  w.join('maren');
  expect(whistleForMilo(w)).toBe('whistle');
  w.part('maren', 'gone');
  expect(whistleForMilo(w)).toBeUndefined();
  w.flag('returned-whistle');
  expect(whistleForMilo(w)).toBe('receipt');
  w.flag('biscuit-picture');
  w.flag('biscuit-signed');
  expect(storyItems(w.tale).filter(i => i.icon === 'portrait').map(i => i.name)).toEqual(['Milo and Biscuit’s drawing']);
  expect(storyItems(w.tale).some(i => i.icon === 'paw')).toBe(false);
});

test('the floor plan stays with the party who pulled it out of the ground', () => {
  const plan = (action: string) => {
    const w = start();
    w.flag(action);
    return storyItems(w.tale).find(item => item.name === 'Floor plan of Number Six');
  };
  expect(plan('half-note')).toBeUndefined();
  expect(plan('half-key')).toBeUndefined();
  expect(plan('half-plan')).toMatchObject({ picture: 'survey', text: expect.stringContaining('kitchen wall') });
});
