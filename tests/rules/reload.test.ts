import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, sortie } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Build, problems, toCreature } from '../../src/rules/character';
import { freshTurn, needsReload } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const fighter: Build = {
  ...PREMADES[0]!, ancestryBoosts: ['str', 'dex'], backgroundBoosts: ['str', 'dex'], keyAbility: 'dex',
  classFeats: ['point-blank-stance', 'sudden-charge'], hands: { main: 'crossbow' }, altHands: { main: 'crossbow' }, armor: 'leather', items: {},
};
const id = 'main:crossbow', attack = 'strike:' + id, reload = 'reload:' + id;

function lane(dice?: LoadedDice, other = 'crossbow') {
  const c = toCreature({ ...fighter, altHands: { main: other } }), wolf = foe('wolf');
  const e = arena([[c, 2, 4], [wolf, 6, 4]], dice);
  const action = (name: string) => actionsFor(e, c).find(a => a.id === name)!;
  const shot = () => act(e, c, attack, { creatures: [wolf.id] });
  return { e, c, wolf, action, shot };
}

test('a two-handed crossbow takes one Interact action per reload, even after a miss', () => {
  const dice = new LoadedDice([d20(1), d20(11), [4, 8]]);
  const { e, c, wolf, action, shot } = lane(dice);
  expect(problems(fighter)).toEqual([]);
  expect(c.freeHand).toBe(false);
  expect(action(attack).badge).toBe('Loaded');
  expect(action(reload)).toBeUndefined();
  shot();
  expect(action(attack)).toMatchObject({ badge: 'Empty', blocked: 'Not loaded' });
  expect(action('watch').blocked).toBe('Not loaded');
  expect(shot().events).toEqual([]);
  expect(c.turn).toMatchObject({ actions: 2, attacks: 1 });
  expect(action(reload)).toMatchObject({ cost: 1, manipulate: 'reloads', provokes: true, blocked: null });
  expect(action(reload).desc).toContain('−5');
  const plan = sortie(e, c, wolf)!;
  expect(plan.legs).toEqual([]);
  expect(plan.reload?.id).toBe(reload);
  expect(plan.strike.id).toBe(attack);
  expect(plan.preview).toMatchObject({ bonus: 4, dc: 15, odds: [0.05, 0.45, 0.5] });
  expect(dice.left).toBe(2);
  expect(c.loaded[id]).toBe(false);
  act(e, c, reload);
  expect(action('watch').blocked).toBeNull();
  expect(action(reload)).toBeUndefined();
  expect(action(attack).preview!(wolf)).toEqual(plan.preview);
  expect(shot().events).toContainEqual(expect.objectContaining({ detail: 'd20 11 +9 (−5 multiple attacks) = 15 vs 15' }));
  expect(c.turn).toMatchObject({ actions: 0, attacks: 2 });
  expect(c.loaded[id]).toBe(false);
  expect(dice.left).toBe(0);
});

test('the last action can prepare a shot, never silently fire it', () => {
  const { e, c, wolf, action, shot } = lane(new LoadedDice([d20(2)]));
  act(e, c, 'point-blank-stance');
  shot();
  expect(sortie(e, c, wolf)).toBeNull();
  expect(action(reload).desc).toContain('Ready for next turn');
  act(e, c, reload);
  expect(c.turn).toMatchObject({ actions: 0, attacks: 1 });
  expect(c.loaded[id]).toBe(true);
  c.turn = freshTurn();
  expect(action(attack).preview!(wolf)).toMatchObject({ bonus: 9, damage: [6.5, 13] });
});

test.each(['crossbow', 'longsword'])('a swap to %s and back remembers the empty main weapon', spare => {
  const { c, e, action, shot } = lane(new LoadedDice([d20(1)]), spare);
  shot();
  const first = c.attacks[0]!;
  act(e, c, 'swap');
  expect(c.attacks[0]).not.toBe(first);
  expect(needsReload(c.attacks[0]!, c.loaded)).toBe(false);
  expect(action('swap').badge).toBe('Empty');
  expect(action(reload)).toBeUndefined();
  act(e, c, 'swap');
  expect(c.attacks[0]).toBe(first);
  expect(action(attack).blocked).toBe('Not loaded');
  expect(c.loaded[id]).toBe(false);
});

test('two identical crossbows can each be emptied and reloaded independently', () => {
  const { e, c, action, shot } = lane(new LoadedDice([d20(1), d20(2)]));
  shot();
  expect(action('swap').badge).toBe('Loaded');
  act(e, c, 'swap');
  expect(action(attack).blocked).toBeNull();
  expect(action(attack).badge).toBe('−5');
  shot();
  expect(c.loaded[id]).toBe(false);
  expect(c.altLoaded?.[id]).toBe(false);
  c.turn = freshTurn();
  act(e, c, reload);
  act(e, c, 'swap');
  expect(c.loaded[id]).toBe(false);
  expect(action('swap').badge).toBe('Loaded');
  act(e, c, reload);
  expect(c.loaded[id]).toBe(true);
  expect(c.altLoaded?.[id]).toBe(true);
});

test('a missed grab check loses the action and preserves both weapons', () => {
  const { e, c, wolf, action } = lane(new LoadedDice([d20(1), d20(4), d20(5)]));
  c.loaded[id] = false;
  const weapon = c.attacks[0];
  drive(e.afflict(c, 'grabbed', 1, wolf));
  expect(sortie(e, c, wolf)).toBeNull();
  act(e, c, 'swap');
  expect(c.attacks[0]).toBe(weapon);
  expect(action('swap').badge).toBe('Loaded');
  act(e, c, reload);
  expect(c.loaded[id]).toBe(false);
  act(e, c, reload);
  expect(c.loaded[id]).toBe(true);
  expect(c.turn).toMatchObject({ actions: 0, attacks: 0 });
});

test('restrained riders cannot reload or start a queued shot', () => {
  const { e, c, wolf, action } = lane();
  c.loaded[id] = false;
  drive(e.afflict(c, 'restrained', 1, wolf));
  expect(action(reload).blocked).toBe('Restrained');
  expect(sortie(e, c, wolf)).toBeNull();
  act(e, c, reload);
  expect(c.loaded[id]).toBe(false);
  expect(c.turn.actions).toBe(3);
});

test.each([12, 20])('a Reactive Strike roll of %i disrupts Reload only on a critical hit', die => {
  const c = toCreature(fighter), guard = foe('orc-veteran'), wolf = foe('wolf', 1);
  const e = arena([[c, 2, 4], [guard, 2, 5], [wolf, 6, 4]], new LoadedDice([d20(die), [1, 8]]));
  c.loaded[id] = false;
  expect(sortie(e, c, wolf)).toBeNull();
  expect(decide(e, c).action).not.toBe(reload);
  const { events } = act(e, c, reload);
  expect(events.find(x => x.t === 'swing')?.degree).toBe(die === 20 ? 3 : 2);
  expect(events.some(x => x.t === 'log' && x.text.includes('reloads Crossbow'))).toBe(die !== 20);
  expect(c.loaded[id]).toBe(die !== 20);
  expect(c.turn).toMatchObject({ actions: 2, attacks: 0 });
  expect(guard.reaction).toBe(false);
});

test('a missed sight check spends the bolt and an empty crossbow cannot fire on watch', () => {
  const { c, e, wolf, shot } = lane(new LoadedDice([d20(2)]));
  drive(e.afflict(c, 'dazzled', 1, wolf));
  c.feats.delete('reactive-strike');
  act(e, c, 'watch', { creatures: [c.id] });
  expect(shot().events).toContainEqual(expect.objectContaining({ detail: 'flat check 2 vs 5' }));
  expect(c.loaded[id]).toBe(false);
  wolf.pos.x = 4;
  const { asks } = drive(e.walk(wolf, [wolf.pos, { x: 3, y: 4 }]));
  expect(asks).toEqual([]);
  expect(c.reaction).toBe(true);
});

test('Keep Watch consumes the reloaded bolt on the reaction, including a miss', () => {
  const { c, e, wolf, action } = lane(new LoadedDice([d20(1)]));
  c.feats.delete('reactive-strike');
  c.loaded[id] = false;
  act(e, c, reload);
  act(e, c, 'watch', { creatures: [c.id] });
  wolf.pos.x = 4;
  const { asks } = drive(e.walk(wolf, [wolf.pos, { x: 3, y: 4 }]));
  expect(asks.map(a => a.kind === 'reaction' && a.name)).toEqual(['Keep Watch']);
  expect(c.reaction).toBe(false);
  expect(c.turn.attacks).toBe(0);
  expect(action(attack).blocked).toBe('Not loaded');
});

test('the reload forecast accounts for revealing a hidden shooter before the attack', () => {
  const { e, c, wolf, action } = lane(new LoadedDice([d20(20)]));
  c.loaded[id] = false;
  e.grid.at({ x: 3, y: 4 })!.cover = true;
  act(e, c, 'hide');
  expect(e.hiddenFrom(c, wolf)).toBe(true);
  expect(decide(e, c).action).toBe(reload);
  const plan = sortie(e, c, wolf)!;
  expect(plan.preview.notes).not.toContain('AC −2 attacker hidden');
  expect(e.hiddenFrom(c, wolf)).toBe(true);
  act(e, c, reload);
  expect(e.hiddenFrom(c, wolf)).toBe(false);
  expect(action(attack).preview!(wolf)).toEqual(plan.preview);
});

test('Flurry keeps both attack penalties clear after reloading', () => {
  const { e, c, wolf, action } = lane();
  c.feats.add('hunt-prey');
  c.feats.add('flurry');
  act(e, c, 'hunt-prey', { creatures: [wolf.id] });
  c.loaded[id] = false;
  c.turn.attacks = 1;
  expect(action(reload).desc).toContain('−3 against prey or −5 otherwise');
  const plan = sortie(e, c, wolf)!;
  expect(plan.preview.bonus).toBe(6);
  act(e, c, reload);
  expect(action(attack).preview!(wolf)).toEqual(plan.preview);
});

test('autoplay reloads a crossbow for a second shot instead of closing to punch', () => {
  const { e, c, shot } = lane(new LoadedDice([d20(1)]));
  shot();
  expect(decide(e, c)).toEqual({ action: reload });
  act(e, c, reload);
  expect(decide(e, c).action).toBe(attack);
});

test('a looter readies a sling across open ground but fights with a machete up close', () => {
  const looter = foe('bandit'), c = hero('pip');
  const e = arena([[looter, 1, 4], [c, 9, 4]]);
  looter.loaded.m1 = false;
  looter.turn.actions = 1;
  expect(decide(e, looter)).toEqual({ action: 'reload:m1' });
  c.pos.x = 2;
  expect(decide(e, looter).action).toBe('strike:m0');
});

test.each([true, false])('a recovered fight preserves whether the second crossbow has its own bolt · modern %s', modern => {
  const { reloads, ...older } = FIGHT_RULES;
  const target = { creatures: ['foe-0'] };
  const t = new Timeline({
    ...older, ...(modern && { reloads }), scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build: fighter, at: { x: 9, y: 6 } }, { build: PREMADES[1]!, at: { x: 8, y: 6 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 4 } }, { id: 'goblin-warrior', at: { x: 11, y: 6 } }],
  }, [{ action: attack, target }]);
  expect(playable(t.save())).toBe(true);
  const back = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, back]) {
    const c = line.e.get(fighter.id), wolf = line.e.get('foe-0');
    expect(!!sortie(line.e, c, wolf)?.reload).toBe(modern);
    expect(decide(line.e, c).action).toBe(modern ? reload : 'stride');
    line.answer({ action: 'swap' });
    while ('event' in line.step) line.proceed();
    expect(line.canAnswer({ action: attack, target })).toBe(modern);
    expect(line.canAnswer({ action: reload })).toBe(!modern);
    line.answer(modern ? { action: attack, target } : { action: reload });
    while ('event' in line.step) line.proceed();
    expect(c.loaded[id]).toBe(!modern);
    expect(wolf.hp).toBe(12);
  }
  expect(back.save()).toEqual(t.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
