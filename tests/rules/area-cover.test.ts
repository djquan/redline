import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed, filthTargets } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { condition } from '../../src/rules/creature';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const wizard = PREMADES.find(b => b.id === 'ilyrene')!;

test.each([false, true])('Gravity Well measures from the chosen center, across a bench · %s', across => {
  const c = toCreature({ ...wizard, level: 5 }), f = foe('archer-sentry');
  const e = arena([[c, 2, 5], [f, 9, 5]], new LoadedDice([[2, 6], [3, 6], [4, 6], [1, 6], d20(10)]));
  e.grid.at({ x: 8, y: 5 })!.cover = true;
  const well = actionsFor(e, c).find(a => a.spell === 'gravity-well')!;
  const point = across ? { x: 7, y: 5 } : f.pos;
  expect(well.preview!(f, point)).toMatchObject({
    dc: 21, bonus: across ? 12 : 10, notes: across ? ['+2 cover'] : [], odds: across ? [0.05, 0.35, 0.6] : [0.05, 0.45, 0.5],
  });
  const { events } = act(e, c, well.id, { point });
  expect(events).toContainEqual(expect.objectContaining({ detail: across ? 'd20 10 +10 (+2 cover) = 22 vs 21' : 'd20 10 +10 = 20 vs 21' }));
  expect(f.maxHp - f.hp).toBe(across ? 5 : 10);
});

test('a cone checks cover separately for every target, even next to the caster', () => {
  const c = hero('ilyrene'), a = foe('archer-sentry'), b = foe('archer-sentry', 1);
  const e = arena([[c, 3, 5], [a, 6, 5], [b, 5, 7]], new LoadedDice([[3, 6], [5, 6], d20(6), d20(6)]));
  e.grid.at({ x: 4, y: 5 })!.cover = true;
  expect(e.cover(c, a)).toBe(0);
  const fire = actionsFor(e, c).find(x => x.spell === 'breathe-fire')!;
  expect(fire.preview!(a).notes).toEqual(['+2 cover']);
  expect(fire.preview!(b).notes).toEqual([]);
  const { events } = act(e, c, fire.id, { point: a.pos });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 6 +10 (+2 cover) = 18 vs 17' }));
  expect([a.maxHp - a.hp, b.maxHp - b.hp]).toEqual([4, 8]);
});

test('the greater cover bonus applies once to areas and leaves Trip, Tumble Through and targeted saves alone', () => {
  const c = hero('ilyrene'), f = foe('archer-sentry');
  c.caster!.spells.push('thunderstrike');
  const e = arena([[c, 4, 5], [f, 5, 5]]);
  e.grid.at({ x: 6, y: 5 })!.cover = true;
  const actions = actionsFor(e, c);
  const tumble = actions.find(a => a.id === 'tumble')!;
  const before = tumble.effect!(f);
  act(e, f, 'take-cover');
  expect(e.saveMods(f, 'ref', [], c, { x: 8, y: 5 }).total).toBe(4);
  expect(e.saveMods(f, 'ref', [], c, c.pos).total).toBe(2);
  expect(e.saveMods(f, 'ref', [], c).total).toBe(0);
  expect(e.saveMods(f, 'will', [], c, { x: 8, y: 5 }).total).toBe(0);
  expect(tumble.effect!(f)).toEqual(before);
  expect(actions.find(a => a.id === 'trip')!.preview!(f).dc).toBe(10 + f.saves.ref);
  f.metal = true;
  expect(actions.find(a => a.spell === 'thunderstrike')!.preview!(f).notes).toEqual(['−1 metal armor']);
});

test('a large creature uses its center, and prone cover in the open only protects against ranged attacks', () => {
  const c = hero('ilyrene'), f = foe('zombie-brute');
  const e = arena([[c, 3, 4], [f, 6, 5]]);
  expect(e.center(f)).toEqual({ x: 6.5, y: 5.5 });
  drive(e.afflict(f, 'prone', 1, c));
  act(e, f, 'take-cover');
  expect(f.effects.find(x => x.id === 'cover')?.note).toBe('prone');
  expect(e.saveMods(f, 'ref', [], c, c.pos).total).toBe(0);
  e.grid.at({ x: 4, y: 5 })!.cover = true;
  expect(e.grid.trace(c.pos, f.pos, cell => cell.cover)).toBe(false);
  expect(e.saveMods(f, 'ref', [], c, c.pos).total).toBe(2);
});

test('Fold the Map measures the blast before the wizard teleports', () => {
  const c = toCreature({ ...wizard, level: 9, learned: ['fold-the-map'] }), f = foe('orc-veteran');
  const e = arena([[c, 3, 5], [f, 5, 5]], new LoadedDice([[1, 6], [2, 6], [2, 6], [3, 6], d20(18)]));
  e.grid.at({ x: 4, y: 5 })!.cover = true;
  act(e, f, 'take-cover');
  const point = { x: 8, y: 5 };
  const fold = actionsFor(e, c).find(a => a.spell === 'fold-the-map')!;
  expect(fold.preview!(f, point).notes).toEqual(['+4 greater cover']);
  const { events } = act(e, c, fold.id, { point });
  expect(c.pos).toEqual(point);
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('(+4 greater cover)') }));
});

test('Grease checks the burst when cast, then only the floor when slipping', () => {
  const c = hero('ilyrene'), f = foe('archer-sentry');
  c.caster!.spells.push('grease');
  const e = arena([[c, 3, 5], [f, 6, 5]], new LoadedDice([d20(5), d20(5)]));
  e.grid.at({ x: 5, y: 5 })!.cover = true;
  act(e, f, 'take-cover');
  const grease = actionsFor(e, c).find(a => a.spell === 'grease')!;
  expect(grease.preview!(f, f.pos).notes).toEqual(['+2 cover']);
  const { events } = act(e, c, grease.id, { point: f.pos });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 5 +10 (+2 cover) = 17 vs 17' }));
  expect(condition(f, 'prone')).toBe(0);
  drive(e.slip(f, e.spills[0]!));
  expect(condition(f, 'prone')).toBe(1);
});

test('Filth Wave stops at walls and gives a save bonus across low obstacles', () => {
  const ooze = foe('sewer-ooze'), c = hero('maren'), ally = hero('ilyrene');
  const e = arena([[ooze, 5, 5], [c, 8, 5], [ally, 5, 8]], new LoadedDice([d20(9), [4, 4]]));
  e.grid.at({ x: 6, y: 5 })!.cover = true;
  e.grid.at({ x: 5, y: 7 })!.sight = true;
  expect(filthTargets(e, ooze)).toEqual([c]);
  const { events } = act(e, ooze, 'filth-wave');
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 9 +6 (+2 cover) = 17 vs 17' }));
  expect([c.maxHp - c.hp, ally.hp]).toEqual([2, ally.maxHp]);
  expect(c.effects.some(x => x.id === 'filthy')).toBe(false);
});

test('a wizard can center a blast between two foes and spare a friend, without targeting solid walls', () => {
  const c = toCreature({ ...wizard, level: 5 }), a = foe('orc-veteran'), b = foe('orc-veteran', 1), ally = hero('maren');
  const e = arena([[c, 1, 5], [a, 9, 3], [b, 9, 7], [ally, 10, 3]]);
  const well = actionsFor(e, c).find(a => a.spell === 'gravity-well')!;
  const wall = { x: 9, y: 5 };
  e.grid.at(wall)!.sight = true;
  expect(aimed(e, c, well, { point: wall })).toBe(false);
  const choice = decide(e, c);
  expect(choice.action).toBe(well.id);
  const cells = areaCells(e, c, well.aim, choice.target!.point);
  expect(caughtIn(e, c, SPELLS['gravity-well']!, well.aim, cells)).toEqual({ foes: [a, b], friends: [] });
});

test.each([true, false])('resuming mid-cast keeps the saved cover rule for Electric Arc · current %s', current => {
  const { areaCover, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(current && { areaCover }), scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build: { ...wizard, level: 5 }, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 9, y: 8 } }],
  });
  line.replay(undefined, 0, true);
  line.answer({ action: 'cast:electric-arc:0', target: { creatures: ['foe-0'] } });
  const copy = Timeline.resume(structuredClone(line.save()));
  expect(copy.save()).toEqual(line.save());
  for (const t of [line, copy]) {
    while ('event' in t.step) t.proceed();
    const target = t.e.get('foe-0');
    expect(target.maxHp - target.hp).toBe(current ? 12 : 6);
  }
  expect(line.mark).toBe(copy.mark);
});
