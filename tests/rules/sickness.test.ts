import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition } from '../../src/rules/creature';
import { toughen } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { checkStench, sicken, stenchAt } from '../../src/rules/sickness';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function approach(...rolls: number[]) {
  const c = hero('maren'), ghoul = foe('ghoul-stalker');
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[c, 5, 5], [ghoul, 8, 5]], dice);
  const step = (x: number) => act(e, c, 'step', { point: { x, y: 5 } });
  const retch = () => actionsFor(e, c).find(a => a.id === 'retch');
  return { c, ghoul, e, dice, step, retch };
}

test('entering Stench checks once, moving within it does not, and a successful Retch grants immunity', () => {
  const { c, e, dice, step, retch } = approach(6, 8);
  expect(stenchAt(e, c, c.pos)).toBeUndefined();
  step(6);
  expect(condition(c, 'sickened')).toBe(1);
  expect(retch()).toMatchObject({ badge: '65%', desc: expect.stringContaining('Fortitude +6 vs DC 14') });
  step(7);
  expect(dice.left).toBe(1);
  act(e, c, 'retch');
  expect(retch()).toBeUndefined();
  expect(stenchAt(e, c, c.pos)).toBeUndefined();
  expect(c.effects.find(f => f.id === 'stench-immunity')?.expires).toEqual({ when: 'start', who: c.id, turns: 10 });
  expect(c.turn.actions).toBe(0);
  expect(dice.left).toBe(0);
});

test('a critical failure slows future turns while sickened and recovery preserves unrelated effects', () => {
  const { c, e, step, retch } = approach(1, 7, 8);
  step(6);
  expect(condition(c, 'slowed')).toBe(1);
  expect(c.turn.actions).toBe(2);
  expect(retch()!.desc).toContain('slow');
  act(e, c, 'retch');
  expect(condition(c, 'slowed')).toBe(1);
  expect(condition(c, 'sickened')).toBe(1);
  drive(e.afflict(c, 'slowed', 1, c));
  act(e, c, 'retch');
  expect(condition(c, 'sickened')).toBe(0);
  expect(c.effects.filter(f => f.condition?.id === 'slowed').map(f => f.source)).toEqual([c.id]);
});

test('a critical failure at turn start costs one action even with stun and Retch cannot refund it', () => {
  const c = hero('maren'), ghoul = foe('ghoul-stalker');
  const e = arena([[c, 5, 5], [ghoul, 7, 5]], new LoadedDice([d20(20), d20(1), d20(1), d20(20)]));
  drive(e.afflict(c, 'stunned', 1, ghoul));
  const fight = e.run();
  let next = fight.next();
  while (!next.done && 'event' in next.value) next = fight.next();
  expect(next.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
  expect(c.turn.actions).toBe(2);
  expect(condition(c, 'slowed')).toBe(1);
  next = fight.next({ action: 'retch' });
  while (!next.done && 'event' in next.value) next = fight.next();
  expect(c.turn.actions).toBe(1);
  expect(condition(c, 'slowed')).toBe(0);
});

test.each(['easy', 'normal', 'hard'] as const)('Retch remembers the Stench DC even after its source dies · %s', challenge => {
  const { c, ghoul, e, step, retch } = approach(2, 15);
  toughen(ghoul, challenge);
  const dc = { easy: 13, normal: 14, hard: 15 }[challenge];
  expect(stenchAt(e, c, { x: 6, y: 5 })?.dc).toBe(dc);
  step(6);
  ghoul.dead = true;
  ghoul.classDc = 40;
  expect(retch()!.desc).toContain('vs DC ' + dc);
  expect(act(e, c, 'retch').events).toContainEqual(expect.objectContaining({ t: 'log', detail: expect.stringContaining('vs ' + dc) }));
});

test('a passed save protects against a different ghoul and lets the rider re-enter safely', () => {
  const { c, e, step, dice } = approach(7);
  step(6);
  const other = foe('ghoul-stalker', 1);
  other.pos = { x: 4, y: 6 };
  e.creatures.push(other);
  step(5);
  step(6);
  expect(dice.left).toBe(0);
  expect(condition(c, 'sickened')).toBe(0);
});

test('Stench calls for another save ten rounds after the first success, even if the rider delays', () => {
  const c = hero('maren'), ghoul = foe('ghoul-stalker');
  ghoul.duty = 'guard the gate';
  const dice = new LoadedDice([d20(20), d20(1), d20(7), d20(6)]);
  const e = arena([[c, 5, 5], [ghoul, 7, 5]], dice);
  const fight = e.run(), first = e.round + 1;
  let next = fight.next();
  for (let turn = 0; turn <= 10; turn++) {
    while (!next.done && 'event' in next.value) next = fight.next();
    expect(next.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
    expect(e.round).toBe(first + turn);
    expect(condition(c, 'sickened')).toBe(turn === 10 ? 1 : 0);
    if (!turn) {
      next = fight.next({ action: 'delay' });
      while (!next.done && 'event' in next.value) next = fight.next();
      expect(e.round).toBe(first);
    }
    next = fight.next({ action: 'end' });
  }
  expect(dice.left).toBe(0);
});

test('equal severity uses the higher DC and the Retch forecast includes a spent Hero Point', () => {
  const { c, e, step, retch, dice } = approach(4, 2, 11);
  step(6);
  drive(sicken(e, c, hero('fizzwick'), 'phantom-pain', 1, 17));
  expect(retch()).toMatchObject({ badge: '50%', desc: expect.stringContaining('Fortitude +6 vs DC 17') });
  act(e, c, 'hero-point');
  expect(retch()!.badge).toBe('75%');
  act(e, c, 'retch');
  expect(dice.left).toBe(0);
  expect(retch()).toBeUndefined();
  expect(c.effects.map(f => f.id)).toEqual(['stench-immunity']);
});

test('a wall, immunity or an undead target prevents the save', () => {
  const { c, e } = approach();
  const wall = e.grid.at({ x: 7, y: 5 })!;
  wall.sight = true;
  drive(e.fold(c, { x: 6, y: 5 }));
  wall.sight = false;
  c.immune = [...c.immune, 'sickened'];
  drive(checkStench(e, c));
  c.immune = [];
  c.traits = [...c.traits, 'undead'];
  drive(checkStench(e, c));
  expect(c.effects).toHaveLength(0);
});

test('teleportation and switching squares expose only the rider who enters', () => {
  const c = hero('maren'), friend = hero('grukka'), ghoul = foe('ghoul-stalker');
  const e = arena([[c, 1, 1], [friend, 3, 5], [ghoul, 8, 5]], new LoadedDice([d20(4), d20(1)]));
  drive(e.fold(c, { x: 6, y: 5 }));
  expect(condition(c, 'sickened')).toBe(1);
  drive(e.swap(c, friend));
  expect(condition(friend, 'slowed')).toBe(1);
  expect(condition(c, 'slowed')).toBe(0);
});

test('a sickened rider can give a drink to somebody else, but cannot drink, eat, or receive a drink while conscious', () => {
  const c = hero('maren'), ally = hero('grukka'), ghoul = foe('ghoul-stalker');
  const e = arena([[c, 5, 5], [ally, 5, 4], [ghoul, 7, 5]], new LoadedDice([d20(2), [3, 8]]));
  c.hp -= 6; ally.hp -= 6;
  c.feats.add('share-supper');
  drive(checkStench(e, c));
  for (const id of ['item:healing-potion', 'share-supper']) {
    act(e, c, id, { creatures: [c.id] });
    expect(c.turn.actions).toBe(3);
  }
  act(e, ally, 'item:elixir-of-life', { creatures: [c.id] });
  expect(ally.turn.actions).toBe(3);
  expect(ally.items['elixir-of-life']).toBe(2);
  act(e, c, 'item:healing-potion', { creatures: [ally.id] });
  expect(c.items['healing-potion']).toBe(0);
  expect(ally.hp).toBe(ally.maxHp - 3);
});

test('allies can still rescue an unconscious sickened rider with a potion', () => {
  const c = hero('maren'), ally = hero('pip'), ghoul = foe('ghoul-stalker');
  const e = arena([[c, 5, 5], [ally, 5, 4], [ghoul, 7, 4]], new LoadedDice([d20(3), [5, 8]]));
  drive(checkStench(e, ally), () => false);
  drive(e.harm(ally, [{ amount: 30, type: 'piercing' }], ghoul));
  expect(ally.dying).toBe(1);
  act(e, c, 'item:healing-potion', { creatures: [ally.id] });
  expect(ally.hp).toBe(5);
  expect(ally.dying).toBe(0);
  expect(condition(ally, 'sickened')).toBe(1);
});

test('the AI spends a last action retching when a sickened rider needs a potion', () => {
  const { e, c, step } = approach(2);
  step(6);
  c.hp = 3;
  c.turn.actions = 1;
  expect(decide(e, c)).toEqual({ action: 'retch' });
});

test('Phantom Pain uses the spell DC, keeps hurting at sickened 1 and ends when the target recovers', () => {
  const caster = hero('fizzwick'), target = foe('orc-veteran');
  caster.caster!.spells.push('phantom-pain');
  const e = arena([[caster, 4, 5], [target, 8, 5]], new LoadedDice([d20(1), [1, 4], [1, 4], d20(13), d20(20)]));
  const dc = caster.caster!.dc;
  act(e, caster, 'cast:phantom-pain:0', { creatures: [target.id] });
  expect(condition(target, 'sickened')).toBe(2);
  expect(target.persistent.mental).toBe('1d4');
  target.persistent.fire = '1d6';
  caster.caster!.dc += 5;
  expect(actionsFor(e, target).find(a => a.id === 'retch')!.desc).toContain('vs DC ' + dc);
  act(e, target, 'retch');
  expect(condition(target, 'sickened')).toBe(1);
  expect(target.persistent.mental).toBe('1d4');
  act(e, target, 'retch');
  expect(condition(target, 'sickened')).toBe(0);
  expect(target.persistent).toEqual({ fire: '1d6' });
});

test('heightened Phantom Pain scales each roll by one die per extra rank and shows both', () => {
  const caster = hero('fizzwick'), target = foe('orc-veteran');
  caster.level = 5;
  caster.caster!.spells.push('phantom-pain');
  const e = arena([[caster, 4, 5], [target, 8, 5]], new LoadedDice([d20(2), [1, 4], [1, 4], [1, 4], [1, 4]]));
  const spell = actionsFor(e, caster).find(a => a.spell === 'phantom-pain')!;
  expect(spell.desc).toMatch(/4d4 mental.*3d4 persistent/);
  expect(spell.preview!(target).damage).toEqual([10, 10]);
  act(e, caster, spell.id, { creatures: [target.id] });
  expect(target.hp).toBe(target.maxHp - 4);
  expect(target.persistent.mental).toBe('3d4');
});

test('a single recovery roll reduces all sources, clearing only their associated effects', () => {
  const { c, e, step, retch } = approach(1, 13, 20);
  step(6);
  drive(sicken(e, c, hero('fizzwick'), 'phantom-pain', 2, 17));
  c.persistent.mental = '1d4';
  expect(retch()!.desc).toContain('Fortitude +5 vs DC 17');
  act(e, c, 'retch');
  expect(condition(c, 'slowed')).toBe(0);
  expect(condition(c, 'sickened')).toBe(1);
  expect(c.persistent.mental).toBeDefined();
  act(e, c, 'retch');
  expect(c.persistent).toEqual({});
});

test.each([true, false])('a step into the aura and its replay agree on whether to roll · modern %s', modern => {
  const { sickness, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(modern && { sickness }), scene: 'metro', time: 'night', challenge: 'easy', seed: 4,
    party: [{ build: PREMADES[0]!, at: { x: 9, y: 6 } }], foes: [{ id: 'ghoul-stalker', at: { x: 6, y: 6 } }],
  });
  line.replay(undefined, 0, true);
  line.answer({ action: 'step', target: { point: { x: 8, y: 6 } } });
  const copy = Timeline.resume(structuredClone(line.save()));
  expect(copy.save()).toEqual(line.save());
  for (const t of [line, copy]) {
    while ('event' in t.step) t.proceed();
    expect(t.canAnswer({ action: 'retch' })).toBe(modern);
  }
  expect(copy.mark).toBe(line.mark);
});
