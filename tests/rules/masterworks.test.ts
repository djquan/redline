import { gustForecast } from '../../src/rules/masterworks';
import { decide } from '../../src/rules/ai';
import { ferryChest, millChest, signalChest } from '../../src/story/relief-fund';
import { expect, test } from 'vitest';
import { actionsFor, strikePreview } from '../../src/rules/actions';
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

test('the bandstand chases out fear and starts a march for nearby friends only', () => {
  const c = hero('grukka'), near = hero('maren'), far = hero('brannoch'), dog = foe('wolf');
  const e = arena([[c, 1, 3], [near, 4, 3], [far, 5, 3], [dog, 2, 3]]);
  BOONS.bandstand!.grant(c);
  for (const x of [near, far, dog]) {
    drive(e.afflict(x, 'frightened', 2, dog));
    drive(e.afflict(x, 'fleeing', 1, dog));
    drive(e.afflict(x, 'clumsy', 1, dog));
  }
  expect(decide(e, c).action).toBe('start-parade');
  const play = () => act(e, c, 'start-parade');
  expect(play().events).toContainEqual({ t: 'parade', id: c.id, targets: [c.id, near.id] });
  for (const x of [near, c]) {
    expect(e.speed(x)).toBe(x.speed + 15);
    expect(x.effects.find(f => f.id === 'parade')?.expires).toEqual({ when: 'start', who: c.id, turns: 1 });
  }
  expect(near.effects.map(f => f.id)).toEqual(['clumsy', 'parade']);
  for (const x of [far, dog]) expect(x.effects.map(f => f.id)).toEqual(['frightened', 'fleeing', 'clumsy']);
  play();
  expect(c.turn.actions).toBe(2);
});

test('the Tin Snail stuns the first foe to deal melee Strike damage, even on a critical hit', () => {
  const c = hero('grukka'), friend = hero('pip'), hook = foe('mudhook'), dog = foe('wolf', 1);
  const e = arena([[c, 2, 3], [friend, 2, 4], [hook, 4, 3], [dog, 3, 3]]);
  BOONS.snail!.grant(c);
  const hit = (x: typeof c, amount: number, melee = true) => drive(e.land(x, x.attacks.find(a => a.melee === melee)!, c, [{ type: 'slashing', amount }], true));
  hit(friend, 1);
  hit(hook, 2, false);
  c.resist.slashing = 3;
  hit(dog, 3);
  expect(c.used.has('snail')).toBe(false);
  dog.reaction = true;
  hit(dog, 4);
  expect(e.canReact(dog)).toBe(false);
  expect(dog.effects.find(f => f.id === 'stunned')?.condition?.value).toBe(1);
  expect(c.used.has('snail')).toBe(true);
  hit(hook, 4);
  expect(hook.effects.find(f => f.id === 'stunned')).toBeUndefined();
});

test('even a collector with every prior drop still has fresh treasures to look for at each stop', () => {
  const w = maker();
  w.tale.pack = previous.slice();
  const rng = new SeededRng(10);
  for (const [level, names] of [
    [5, ['glasshouse', 'mitt']],
    [6, ['bandstand', 'snail']],
    [7, ['theatre', 'alleycat']],
    [8, ['pencil', 'boxcamera']],
    [9, ['bellows', 'rescue-lamp']],
    [10, ['planetarium', 'fastclock']],
  ] as const) {
    w.tale.level = level;
    const draw = () => spoils(rng, w.tale, w.party(), 1, false);
    const found: string[] = [];
    for (const _ of names) {
      const loot = draw(), id = loot.drops[0]!;
      expect(validSpoils(loot)).toBe(true);
      expect(loot.stamps?.[id]).toBeDefined();
      expect(setOf(id)).toBeDefined();
      expect(quality(id)).toBe('Masterwork');
      expect(FINDS).not.toContain(id);
      w.openChest({ id, stamp: loot.stamps![id], source: 'Battle' });
      found.push(id);
    }
    expect(new Set(found)).toEqual(new Set(names));
    expect(draw().drops).toEqual([]);
  }
});

test('a shadow takes one enemy hit on behalf of a friend, and cannot be doubled up', () => {
  const c = hero('grukka'), friend = hero('maren'), far = hero('pip'), dog = foe('wolf');
  const e = arena([[c, 1, 2], [friend, 7, 2], [far, 8, 2], [dog, 7, 3]]);
  BOONS.theatre!.grant(c);
  BOONS.theatre!.grant(far);
  const cast = (by: typeof c, on: typeof c) => act(e, by, 'cast-shadow', { creatures: [on.id] });
  cast(c, far); cast(c, dog);
  e.grid.at({ x: 6, y: 2 })!.sight = true;
  cast(c, friend);
  expect(c.turn.actions).toBe(3);
  e.grid.at({ x: 6, y: 2 })!.sight = false;
  friend.hp = 4;
  expect(decide(e, c)).toMatchObject({ action: 'cast-shadow', target: { creatures: [friend.id] } });
  cast(c, friend);
  cast(far, friend);
  expect(far.turn.actions).toBe(3);
  expect(friend.effects.find(x => x.id === 'paper-shadow')?.expires).toEqual({ when: 'start', who: c.id, turns: 1 });
  drive(e.harm(friend, [{ type: 'fire', amount: 1 }], dog, { magical: true }));
  const hit = (by: typeof c) => drive(e.land(by, by.attacks[0]!, friend, [{ type: 'slashing', amount: 1 }], true));
  expect(hit(far).result).toBe(1);
  expect(hit(dog).result).toBe(0);
  expect(friend.hp).toBe(2);
  expect(friend.effects.find(x => x.id === 'paper-shadow')).toBeUndefined();
  expect(hit(dog).result).toBe(1);
  cast(c, c);
  expect(c.turn.actions).toBe(2);
  cast(far, far);
  expect(far.effects.some(x => x.id === 'paper-shadow')).toBe(true);
});

test('the Alley Cat hides its wearer from every foe on a close call and respects the usual rules for hiding', () => {
  const c = hero('pip'), dog = foe('wolf'), other = foe('wolf', 1);
  const e = arena([[c, 1, 2], [dog, 2, 2], [other, 9, 3]]);
  BOONS.alleycat!.grant(c);
  c.hp = Math.floor(c.maxHp / 2) + 2;
  const hit = () => drive(e.harm(c, [{ type: 'force', amount: 1 }], dog));
  hit();
  expect(c.used.has('alleycat')).toBe(false);
  hit();
  for (const x of [dog, other]) {
    expect(e.hiddenFrom(c, x)).toBe(true);
    expect(e.offGuardReason(x, c)).toBe('attacker hidden');
    expect(e.flatDc(x, c)).toBeGreaterThan(0);
  }
  act(e, c, 'step', { point: { x: 1, y: 3 } });
  expect(e.hiddenFrom(c, dog)).toBe(true);
  act(e, c, 'stride', { point: { x: 1, y: 5 } });
  expect(e.hiddenFrom(c, dog)).toBe(false);
  hit();
  expect(e.hiddenFrom(c, other)).toBe(false);
});

for (const item of ['mitt', 'theatre']) test(item + ' intercepts a direct flask hit before the contents can burn or splash', () => {
  const thrower = hero('pip'), target = foe('orc-scrapper'), near = hero('maren');
  const e = arena([[thrower, 3, 3], [target, 6, 3], [near, 6, 4]], new LoadedDice([[20, 20], [5, 8]]));
  BOONS[item]!.grant(target);
  if (item === 'theatre') act(e, target, 'cast-shadow', { creatures: [target.id] });
  thrower.items['alchemists-fire'] = 1;
  const { events } = act(e, thrower, 'item:alchemists-fire', { creatures: [target.id] });
  expect(events.find(ev => ev.t === 'swing')).toMatchObject({ degree: 3 });
  expect(target.persistent).toEqual({});
  expect(events.filter(ev => ev.t === 'hurt')).toEqual([]);
  expect(thrower.items['alchemists-fire']).toBe(0);
});

test('a Red Pencil corrects one narrow Strike miss and the forecast counts just those rolls', () => {
  for (const luck of [-1, 0, 1]) {
    const tally = [0, 0, 0];
    let chance: number[] = [];
    for (let i = 1; i <= 20; i++) for (let j = 1; j <= (luck ? 20 : 1); j++) {
      const c = hero('maren'), dog = foe('wolf'), sword = c.attacks[0]!;
      BOONS.pencil!.grant(c);
      const dice: [number, number][] = [[i, 20]];
      if (luck) dice.push([j, 20]);
      if (luck) c.effects.push({ id: luck === 1 ? 'inspired' : 'foretold', source: c.id, name: 'Fortune' });
      const e = arena([[c, 2, 2], [dog, 3, 2]], new LoadedDice([...dice, [3, 8]]));
      dog.ac = e.attackBonus(c, sword, dog).total + 12;
      const tip = strikePreview(e, c, sword, dog);
      chance = tip.odds;
      expect(tip.notes.join(' ')).toContain('Red Pencil');
      const r = drive(e.strike(c, sword, dog, { hold: true })).result;
      const die = luck ? (luck === 1 ? Math.max(i, j) : Math.min(i, j)) : i;
      expect(c.used.has('pencil')).toBe(die === 10 || die === 11);
      expect(r.degree >= 2).toBe(die >= 10);
      tally[r.degree === 3 ? 0 : r.degree === 2 ? 1 : 2]!++;
    }
    tally.forEach((n, i) => expect(chance[i]).toBeCloseTo(n / (luck ? 400 : 20)));
  }
});

test('a second miss stays a miss, even when the turn is fresh', () => {
  const c = hero('maren'), dog = foe('wolf'), sword = c.attacks[0]!;
  const e = arena([[c, 1, 1], [dog, 2, 1]], new LoadedDice([[9, 20], [3, 8], [9, 20]]));
  dog.ac = e.attackBonus(c, sword, dog).total + 10;
  BOONS.pencil!.grant(c);
  expect(drive(e.strike(c, sword, dog, { hold: true })).result.degree).toBe(2);
  c.turn.attacks = 0;
  expect(strikePreview(e, c, sword, dog).notes.join(' ')).not.toContain('Red Pencil');
  expect(drive(e.strike(c, sword, dog, { hold: true })).result.degree).toBe(1);
});

test('the Box Camera returns its subject at the end of their turn and never displaces another occupant', () => {
  for (const occupied of [false, true]) {
    const c = hero('grukka'), ally = hero('maren'), dog = foe('wolf');
    const e = arena([[c, 2, 2], [ally, 3, 3], [dog, 14, 2]]);
    c.initiative = 100; ally.initiative = 70;
    BOONS.boxcamera!.grant(c);
    const shoot = (id: string) => act(e, c, 'take-picture', { creatures: [id] });
    shoot(dog.id);
    expect(c.turn.actions).toBe(3);
    shoot(ally.id);
    expect(ally.effects.find(f => f.id === 'snapshot')?.note).toBe('3,3');
    shoot(c.id);
    expect(c.turn.actions).toBe(2);
    ally.pos = { x: 6, y: 3 };
    if (occupied) c.pos = { x: 3, y: 3 };
    const game = e.run();
    for (let n = game.next(); !n.done; n = game.next({ action: 'end' })) {
      if ('event' in n.value && n.value.event.t === 'turn' && n.value.event.id === dog.id) break;
    }
    expect(ally.effects.some(f => f.id === 'snapshot')).toBe(false);
    expect(ally.pos).toEqual({ x: occupied ? 6 : 3, y: 3 });
  }
});

test('photograph a charging melee foe with the last action and send it back after its turn', () => {
  const c = hero('grukka'), dog = foe('wolf');
  const e = arena([[c, 3, 3], [dog, 11, 3]]);
  BOONS.boxcamera!.grant(c);
  c.turn.actions = 1;
  c.initiative = 90;
  const a = decide(e, c);
  expect(a).toMatchObject({ action: 'take-picture', target: { creatures: [dog.id] } });
  act(e, c, a.action, a.target);
  const game = e.run();
  let stepped = false;
  for (let n = game.next(); !n.done; n = game.next({ action: 'end' })) {
    if (!('event' in n.value)) continue;
    const ev = n.value.event;
    if (ev.t === 'step' && ev.id === dog.id && ev.kind !== 'fold') stepped = true;
    if (ev.t === 'round' && ev.round === 4) break;
  }
  expect(stepped).toBe(true);
  expect(dog.pos).toEqual({ x: 11, y: 3 });
  expect(dog.effects.find(f => f.id === 'snapshot')).toBeUndefined();
});

test('the bellows reach the far foe first, so the near one can follow, but spare friends and anyone behind cover', () => {
  const c = hero('grukka'), ally = hero('maren'), near = foe('wolf'), far = foe('wolf', 1), out = foe('wolf', 2), hidden = foe('wolf', 3);
  const e = arena([[c, 4, 4], [near, 5, 4], [far, 6, 4], [out, 4, 7], [hidden, 4, 2], [ally, 3, 4]]);
  BOONS.bellows!.grant(c);
  e.grid.at({ x: 4, y: 3 })!.sight = true;
  const wind = () => act(e, c, 'north-wind');
  expect(wind().events).toContainEqual({ t: 'gust', id: c.id, targets: [far.id, near.id] });
  expect([far.pos.x, near.pos.x]).toEqual([9, 8]);
  expect([ally.pos.x, out.pos.y, hidden.pos.y]).toEqual([3, 7, 2]);
  wind();
  expect(c.turn.actions).toBe(2);
});

test('North Wind previews the squares freed by the first push and stops at the new blocker without consuming a die', () => {
  const c = hero('grukka'), near = foe('wolf'), far = foe('wolf', 1), edge = foe('wolf', 2);
  const e = arena([[c, 4, 4], [near, 5, 4], [far, 6, 4], [edge, 4, 2]], new LoadedDice([]));
  e.grid.at({ x: 8, y: 4 })!.blocked = true;
  const pit = { name: 'the well', falls: 'falls', type: 'bludgeoning' as const, dice: '1d6', dc: 15 };
  e.grid.at({ x: 4, y: 0 })!.hazard = pit;
  BOONS.bellows!.grant(c);
  const forecast = gustForecast(e, c);
  expect(forecast.map(m => [m.foe.id, m.path.at(-1)])).toEqual([
    [far.id, { x: 7, y: 4 }], [edge.id, { x: 4, y: 1 }], [near.id, { x: 6, y: 4 }],
  ]);
  expect(forecast[1]!.hazard).toBe(pit);
  expect([far.pos.x, near.pos.x, edge.pos.y]).toEqual([6, 5, 2]);
  expect(c.used.has('bellows')).toBe(false);
  expect(c.turn.actions).toBe(3);
  delete e.grid.at({ x: 4, y: 0 })!.hazard;
  const ends = gustForecast(e, c).map(m => m.path.at(-1));
  act(e, c, 'north-wind');
  expect([far.pos, edge.pos, near.pos]).toEqual(ends);
});

test('the bellows AI saves the charge when both foes are pinned to a wall', () => {
  const c = hero('ilyrene'), a = foe('wolf'), b = foe('wolf', 1);
  const e = arena([[c, 1, 1], [a, 0, 1], [b, 1, 0]]);
  BOONS.bellows!.grant(c);
  c.hp = 1;
  expect(decide(e, c).action).not.toBe('north-wind');
  c.pos = { x: 5, y: 5 }; a.pos = { x: 4, y: 5 }; b.pos = { x: 5, y: 4 };
  expect(decide(e, c).action).toBe('north-wind');
});

test('the Rescue Lamp waits for a full run, then saves a fallen friend once before helping the walking wounded', () => {
  const c = hero('grukka'), ally = hero('maren'), far = hero('brannoch'), dog = foe('wolf');
  const e = arena([[c, 2, 4], [ally, 6, 5], [far, 12, 4], [dog, 7, 1]]);
  BOONS['rescue-lamp']!.grant(c);
  ally.hp = far.hp = 0;
  ally.dying = far.dying = 1;
  c.hp = 1;
  const stride = (x: number) => act(e, c, 'stride', { point: { x, y: 4 } });
  stride(4);
  expect(c.used.has('rescue-lamp')).toBe(false);
  stride(7);
  expect(ally.dying).toBe(0);
  expect(ally.hp).toBe(15);
  expect(c.hp).toBe(1);
  expect(c.used.has('rescue-lamp')).toBe(true);
  stride(10);
  expect(far.hp).toBe(0);
});

test('a lamp stays lit if nobody in sight is hurt and can heal the wearer on a later Stride', () => {
  const c = hero('grukka'), ally = hero('maren'), dog = foe('wolf');
  const e = arena([[c, 2, 4], [ally, 5, 6], [dog, 11, 2]]);
  BOONS['rescue-lamp']!.grant(c);
  ally.hp = 1;
  e.grid.at({ x: 5, y: 5 })!.sight = true;
  act(e, c, 'stride', { point: { x: 5, y: 4 } });
  expect(c.used.has('rescue-lamp')).toBe(false);
  c.hp = 1;
  act(e, c, 'stride', { point: { x: 8, y: 4 } });
  expect(c.hp).toBe(16);
  expect(ally.hp).toBe(1);
});

test('the lamp forecast respects missing HP, House Call and the one use of Second Helping without spending it', () => {
  const c = hero('maren'), e = arena([[c, 2, 2], [foe('wolf'), 11, 1]]);
  c.maxHp = 40;
  c.hp = 2;
  c.feats.add('second-helping');
  c.feats.add('house-call');
  expect(e.healing(c, 15).amount).toBe(21);
  expect(c.used.has('second-helping')).toBe(false);
  drive(e.heal(c, 15));
  expect(c.hp).toBe(23);
  expect(e.healing(c, 15).amount).toBe(17);
  c.hp = 38;
  expect(e.healing(c, 15).amount).toBe(2);
});

test('the first battle drop at a new level draws from that level, even after a peaceful stretch', () => {
  for (const [level, pair] of [
    [6, ['bandstand', 'snail']], [7, ['theatre', 'alleycat']], [8, ['boxcamera', 'pencil']],
    [9, ['bellows', 'rescue-lamp']], [10, ['fastclock', 'planetarium']],
  ] as const) {
    const w = maker();
    w.tale.level = level;
    w.tale.pack = [{ id: 'mitt', source: 'Battle' }];
    const seen = new Set<string>();
    for (let seed = 0; seed < 15; seed++) {
      const loot = spoils(new SeededRng(104 * seed + 7), w.tale, w.party(), 1, false);
      const id = loot.drops[0]!;
      expect(pair).toContain(id);
      expect(loot.stamps?.[id]).toBeDefined();
      seen.add(id);
    }
    expect(seen.size).toBe(2);
  }
});

test('the Fast Clock advances an action from the next turn and then runs on time again', () => {
  const c = hero('maren'), slow = foe('zombie-shambler');
  c.initiative = 50;
  const e = arena([[c, 1, 1], [slow, 18, 18]]);
  BOONS.fastclock!.grant(c);
  const game = e.run(), turns = [];
  for (let s = game.next(); !s.done && turns.length < 3; s = game.next({ action: 'end' })) {
    if ('ask' in s.value && s.value.ask.kind === 'turn') {
      turns.push([c.turn.actions, c.effects.some(f => f.id === 'on-loan')]);
    }
  }
  expect(turns).toEqual([[4, true], [2, false], [3, false]]);
});

test('the planetarium shines on foes in sight, skips immune conditions, and leaves friends alone', () => {
  const c = hero('grukka'), ally = hero('maren'), wolf = foe('wolf'), far = foe('wolf', 1), hidden = foe('wolf', 2), immune = foe('wolf', 3);
  const e = arena([[c, 3, 3], [ally, 3, 4], [wolf, 9, 3], [far, 10, 3], [hidden, 3, 8], [immune, 2, 2]]);
  e.grid.at({ x: 3, y: 5 })!.sight = true;
  immune.immune.push('dazzled');
  BOONS.planetarium!.grant(c);
  const show = () => act(e, c, 'star-show');
  expect(show().events).toContainEqual({ t: 'star-show', id: c.id, targets: [wolf.id, immune.id] });
  expect(e.flatDc(wolf, c)).toBeGreaterThan(0);
  expect(e.offGuardReason(wolf, c)).toBe('off-guard');
  expect(e.flatDc(immune, c)).toBe(0);
  expect(e.offGuardReason(immune, c)).toBe('off-guard');
  for (const x of [ally, far, hidden, c]) expect(x.effects).toEqual([]);
  for (const f of wolf.effects) expect(f.expires).toEqual({ when: 'start', who: c.id, turns: 1 });
  c.turn.actions = 3;
  show();
  expect(c.turn.actions).toBe(3);
});
