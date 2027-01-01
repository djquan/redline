import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function grabbed(c = hero('pip'), ...rolls: [number, number][]) {
  const z = foe('zombie-shambler'), dice = new LoadedDice(rolls);
  const e = arena([[c, 5, 5], [z, 6, 5]], dice);
  drive(e.afflict(c, 'grabbed', 1, z));
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  return { c, z, e, action, dice };
}

test('a failed check costs the action but leaves the potion and Hero Point ready', () => {
  const { c, e, action, dice } = grabbed(hero('maren'), d20(4), d20(5), [3, 8]);
  c.hp -= 8;
  e.apply(c, { id: 'inspired', source: c.id, name: 'Hero Point' });
  const id = 'item:healing-potion', target = { creatures: [c.id] };
  expect(action(id)).toMatchObject({ grabCheck: true, provokes: true });
  const { events } = act(e, c, id, target);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'flat check 4 vs 5' }));
  expect(events.some(ev => ev.t === 'pose')).toBe(false);
  expect(c.hp).toBe(c.maxHp - 8);
  expect(c.items['healing-potion']).toBe(1);
  expect(c.turn.actions).toBe(2);
  expect(act(e, c, id, target).events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'flat check 5 vs 5' }));
  expect(c.items['healing-potion']).toBe(0);
  expect(c.hp).toBe(c.maxHp - 5);
  expect(c.effects.some(x => x.id === 'inspired')).toBe(true);
  expect(dice.left).toBe(0);
});

test('a failed swap keeps both weapons, a successful swap does not turn the bow shot into a manipulate action', () => {
  const { c, e, z, action, dice } = grabbed(hero('pip'), d20(1), d20(20), d20(1));
  const hands = c.attacks, spare = c.altAttacks;
  act(e, c, 'swap');
  expect(c.attacks).toBe(hands);
  act(e, c, 'swap');
  expect(c.attacks).toBe(spare);
  const bow = action('strike:main:shortbow');
  expect(bow).toMatchObject({ grabCheck: false, provokes: true });
  act(e, c, bow.id, { creatures: [z.id] });
  expect(c.turn.attacks).toBe(1);
  expect(dice.left).toBe(0);
});

test('a grabbed rider must reload successfully before a crossbow can fire', () => {
  const { c, e, action } = grabbed(toCreature({ ...PREMADES[0]!, hands: { main: 'crossbow' } }), d20(4), d20(5));
  c.loaded['main:crossbow'] = false;
  act(e, c, 'reload:main:crossbow');
  expect(action('strike:main:crossbow').blocked).toBe('Not loaded');
  act(e, c, 'reload:main:crossbow');
  expect(action('strike:main:crossbow').blocked).toBeNull();
  expect(c.turn.actions).toBe(1);
});

test('a lost two-action spell spends one slot and the shape, with no save, attack or cast', () => {
  const { c, e, z, dice } = grabbed(hero('ilyrene'), d20(3));
  c.turn.shape = 'reach';
  const { events } = act(e, c, 'cast:fear:0', { creatures: [z.id] });
  expect(c.caster!.spent).toEqual(['fear']);
  expect(c.turn.shape).toBeUndefined();
  expect(c.turn.actions).toBe(1);
  expect(events.some(ev => ev.t === 'cast')).toBe(false);
  expect(condition(z, 'frightened')).toBe(0);
  expect(dice.left).toBe(0);
});

test('a grip costs a focus point on failure and cannot stop a hands-free spell', () => {
  const { c, e, z, dice } = grabbed(hero('ilyrene'), d20(2));
  const focus = c.caster!.focus;
  act(e, c, 'cast:force-bolt:0', { creatures: [z.id] });
  expect(c.caster!.focus).toBe(focus - 1);
  expect(z.hp).toBe(z.maxHp);
  act(e, c, 'cast:shield:0');
  expect(c.effects.some(f => f.id === 'shield-spell')).toBe(true);
  expect(dice.left).toBe(0);
});

test('the AI prefers the rapier when a hound can interrupt its projectile spell', () => {
  const bard = hero('fizzwick'), dog = foe('ticket-hound');
  const e = arena([[bard, 5, 5], [dog, 6, 5]], new LoadedDice([]));
  expect(decide(e, bard).action).toBe('cast:telekinetic-projectile:0');
  drive(e.afflict(bard, 'grabbed', 1, dog));
  expect(decide(e, bard).action).toBe('strike:main:rapier');
});

test('two grips still require only one check for a three-action spell', () => {
  const c = hero('ilyrene'), z = foe('zombie-shambler'), dog = foe('ticket-hound', 1);
  const dice = new LoadedDice([d20(5), [1, 4], [2, 4], [3, 4]]);
  const e = arena([[c, 5, 5], [dog, 6, 5], [z, 5, 6]], dice);
  for (const source of [dog, z]) drive(e.afflict(c, 'grabbed', 1, source));
  expect(c.effects.filter(f => f.condition?.id === 'grabbed')).toHaveLength(2);
  const { events } = act(e, c, 'cast:force-barrage:2', { creatures: [dog.id] });
  expect(events.filter(x => x.t === 'log' && x.detail?.includes('flat check'))).toHaveLength(1);
  expect(c.turn.actions).toBe(0);
  expect(dog.hp).toBe(dog.maxHp - 9);
  expect(dice.left).toBe(0);
});

test('restraint forbids attacks and manipulate spells, but still allows a song and a saving throw spell', () => {
  const c = hero('fizzwick'), z = foe('zombie-shambler');
  const e = arena([[c, 5, 5], [z, 6, 5]], new LoadedDice([d20(5), [2, 4]]));
  c.caster!.spells.push('concordant-choir');
  drive(e.afflict(c, 'restrained', 1, z));
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  for (const id of ['cast:telekinetic-projectile:0', 'cast:fear:0', 'swap', 'item:elixir-of-life']) {
    expect(action(id)).toMatchObject({ blocked: 'Restrained', grabCheck: false });
  }
  expect(action('escape').blocked).toBeNull();
  act(e, c, 'cast:courageous-anthem:0');
  expect(c.effects.some(f => f.id === 'anthem')).toBe(true);
  act(e, c, 'cast:concordant-choir:0', { creatures: [z.id] });
  expect(z.hp).toBeLessThan(z.maxHp);
  expect(condition(c, 'restrained')).toBe(1);
});

test('the grab check precedes the Medicine check and does not use up treatment on failure', () => {
  const c = hero('fizzwick'), ally = hero('pip'), z = foe('zombie-shambler');
  c.feats.add('battle-medicine');
  ally.hp = 0; ally.dying = 1;
  const e = arena([[c, 5, 5], [z, 6, 5], [ally, 4, 5]], new LoadedDice([d20(1), d20(4)]));
  drive(e.afflict(c, 'grabbed', 1, z));
  for (const id of ['first-aid', 'battle-medicine']) act(e, c, id, { creatures: [ally.id] });
  expect(ally.used.has('battle-medicine')).toBe(false);
  expect(ally.dying).toBe(1);
  expect(c.turn.actions).toBe(0);
});

test('an unlit oil spill survives a failed check', () => {
  const { c, e } = grabbed(hero('pip'), d20(2));
  e.spills.push({ kind: 'oil', cells: new Set(['5,6']), dc: 15 });
  act(e, c, 'match', { point: { x: 5, y: 6 } });
  expect(c.turn.actions).toBe(2);
  expect(e.spills[0]!.until).toBeUndefined();
});

test('a critical Reactive Strike interrupts before any flat check or healing', () => {
  const c = hero('pip'), orc = foe('orc-veteran');
  const e = arena([[c, 5, 5], [orc, 6, 5]], new LoadedDice([d20(20), [1, 8]]));
  drive(e.afflict(c, 'grabbed', 1, orc));
  c.hp--;
  const { events } = act(e, c, 'item:elixir-of-life', { creatures: [c.id] });
  expect(events.some(x => x.t === 'log' && x.text.includes('disrupted'))).toBe(true);
  expect(c.items['elixir-of-life']).toBe(1);
  expect(orc.reaction).toBe(false);
  expect(c.turn.actions).toBe(2);
});

test('a critical Reactive Strike costs the caster the slot even before the grab check', () => {
  const c = hero('ilyrene'), orc = foe('orc-veteran');
  const e = arena([[c, 5, 5], [orc, 6, 5]], new LoadedDice([d20(20), [1, 8]]));
  drive(e.afflict(c, 'grabbed', 1, orc));
  const { events } = act(e, c, 'cast:fear:0', { creatures: [orc.id] });
  expect(events.some(x => x.t === 'log' && x.text.includes('disrupted'))).toBe(true);
  expect(c.caster!.spent).toEqual(['fear']);
  expect(c.turn.actions).toBe(1);
  expect(events.some(x => x.t === 'cast')).toBe(false);
});

test('an illegal target never spends an action, slot or grab check', () => {
  const { c, e } = grabbed(hero('ilyrene'));
  c.turn.shape = 'reach';
  act(e, c, 'cast:fear:0', { creatures: [c.id] });
  expect(c.caster!.spent).toHaveLength(0);
  expect(c.turn.shape).toBe('reach');
  expect(c.turn.actions).toBe(3);
});

test.each([true, false])('after a potion attempt the saved grip rules reproduce the same roll and inventory · modern %s', modern => {
  const { gripChecks, ...prior } = FIGHT_RULES;
  const t = new Timeline({
    ...prior, ...(modern && { gripChecks }), scene: 'metro', time: 'night', challenge: 'easy', seed: 86,
    party: [{ build: PREMADES[0]!, at: { x: 9, y: 6 } }], foes: [{ id: 'zombie-shambler', at: { x: 9, y: 5 } }],
  });
  t.replay(undefined, 0, true);
  expect(condition(t.heroes[0]!, 'grabbed')).toBe(1);
  t.answer({ action: 'item:healing-potion', target: { creatures: ['maren'] } });
  const save = structuredClone(t.save());
  const copy = Timeline.resume(save);
  expect(copy.save()).toEqual(save);
  for (const line of [t, copy]) {
    while ('event' in line.step) line.proceed();
    expect(line.heroes[0]!.items['healing-potion']).toBe(modern ? 1 : 0);
    expect(line.heroes[0]!.hp).toBe(modern ? 13 : 14);
  }
  expect(copy.mark).toBe(t.mark);
});
