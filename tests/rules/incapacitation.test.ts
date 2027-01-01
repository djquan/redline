import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { type Command, actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { type Creature, canAct, condition } from '../../src/rules/creature';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const mentalist = (level: number) => ({ ...PREMADES.find(b => b.id === 'ilyrene')!, subclass: 'mentalism', spells: ['sleep', 'fear'], level });
const wizard = (level = 1) => toCreature(mentalist(level));
const colors = 'cast:dizzying-colors:0';
const push = 'cast:charming-push:0';
const target = (x: Creature) => ({ creatures: [x.id] });

function playTurns(e: ReturnType<typeof arena>, c: Creature) {
  const fight = e.run();
  return (command?: Command) => {
    let step = fight.next(command);
    while (!step.done && 'event' in step.value) step = fight.next();
    expect(step.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
  };
}

for (const level of [1, 2, 3, 4, 5, 7, 9, 10]) {
  test(`level ${level} spellcasting protects only targets above twice the current rank`, () => {
    const c = wizard(level), equal = foe('cultist'), higher = foe('cultist', 1);
    const rank = Math.ceil(level / 2);
    equal.level = 2 * rank;
    higher.level = equal.level + 1;
    const dice = new LoadedDice([d20(9), d20(9)]);
    const e = arena([[c, 5, 5], [equal, 6, 5], [higher, 6, 6]], dice);
    equal.saves.will = higher.saves.will = c.caster!.dc - 10;
    const spells = actionsFor(e, c).filter(a => a.incapacitationRank);
    expect(spells.map(a => a.spell).sort()).toEqual(['charming-push', 'dizzying-colors', 'sleep']);
    for (const a of spells) {
      expect(a.desc).toContain(`Rank ${rank}. Level ${higher.level} and up`);
      expect(a.preview!(equal).odds).toEqual([0.05, 0.4, 0.55]);
      expect(a.preview!(higher).odds).toEqual([0, 0.05, 0.95]);
    }
    const { events } = act(e, c, colors, { point: equal.pos });
    expect(condition(equal, 'stunned')).toBe(1);
    expect(condition(equal, 'blinded')).toBe(1);
    expect(condition(higher, 'dazzled')).toBe(1);
    expect(condition(higher, 'blinded')).toBe(0);
    expect(events.filter(ev => ev.t === 'log' && ev.detail?.includes('failure → success'))).toHaveLength(1);
    expect(dice.left).toBe(0);
  });
}

test.each(['plain', 'inspired', 'foretold'])('the forecast matches every d20 result with a protected natural 1 · %s', luck => {
  const c = wizard(), enemy = foe('cultist');
  enemy.level = 3;
  const rolls = Array.from({ length: 20 }, (_, i) => d20(i + 1));
  const dice = new LoadedDice(luck === 'plain' ? rolls : rolls.flatMap(a => rolls.flatMap(b => [a, b])));
  const e = arena([[c, 5, 5], [enemy, 6, 5]], dice);
  const inspire = () => { if (luck !== 'plain') e.apply(enemy, { id: luck, name: luck, source: c.id }); };
  inspire();
  const preview = actionsFor(e, c).find(a => a.id === push)!.preview!(enemy);
  expect(preview.odds[0]).toBe(0);
  const counts = [0, 0, 0, 0], n = dice.left / (luck === 'plain' ? 1 : 2);
  for (let i = 0; i < n; i++) {
    inspire();
    const { result, events } = drive(e.save(enemy, 'will', c.caster!.dc, SPELLS['charming-push']!.traits, c));
    if (!i) {
      expect(result).toBe(1);
      expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 1 +4 = 5 vs 17 · Rank 1 vs level 3 · critical failure → failure' }));
    }
    counts[result]!++;
  }
  expect(counts[1]! / n).toBe(preview.odds[1]);
  expect(counts[2]! / n).toBe(preview.incapacitation!.success);
  expect(dice.left).toBe(0);
});

test('a saved result needs no reroll, and Last Chance is still available', () => {
  const c = wizard(), rider = hero('pip');
  rider.level = 3;
  rider.feats.add('halfling-luck');
  rider.feats.add('last-chance');
  const e = arena([[c, 5, 5], [rider, 6, 5]], new LoadedDice([d20(9), d20(1), d20(17)]));
  const save = () => drive(e.save(rider, 'will', rider.saves.will + 10, SPELLS.sleep!.traits, c));
  expect(save()).toMatchObject({ result: 2, asks: [] });
  expect(rider.used.has('halfling-luck')).toBe(false);
  const rerolled = save();
  expect(rerolled.asks).toMatchObject([{ name: 'Second chance' }]);
  expect(rerolled.result).toBe(3);
  expect(rider.used.has('last-chance')).toBe(false);
});

test('Last Chance converts the first unprotected critical failure in the preview and the fight', () => {
  const c = wizard(), rival = foe('cultist');
  rival.feats.add('last-chance');
  const e = arena([[c, 5, 5], [rival, 6, 5]], new LoadedDice([d20(1)]));
  const spell = actionsFor(e, c).find(a => a.id === push)!;
  expect(spell.preview!(rival).odds[0]).toBe(0);
  act(e, c, push, target(rival));
  expect(rival.used.has('last-chance')).toBe(true);
  expect(condition(rival, 'stunned')).toBe(0);
  expect(rival.effects.map(f => f.id)).toContain('pacified');
  expect(spell.preview!(rival).odds[0]).toBe(0.15);
});

test('an enemy spellcaster keeps the game’s rank two cap', () => {
  const mage = wizard(9), rider = hero('maren');
  mage.side = 'foe';
  rider.level = 5;
  const e = arena([[mage, 5, 5], [rider, 6, 5]]);
  expect(actionsFor(e, mage).find(a => a.id === colors)!.preview!(rider).incapacitation).toMatchObject({ rank: 2, improved: true });
});

test('Sleep skips immune minds and unconsciousness immunity without consuming fortune or extra saves', () => {
  const c = wizard(), zombie = foe('zombie-shambler'), wight = foe('wight', 1), rival = foe('cultist', 2);
  const dice = new LoadedDice([d20(9)]);
  const e = arena([[c, 4, 5], [zombie, 6, 5], [wight, 6, 6], [rival, 7, 5]], dice);
  e.apply(zombie, { id: 'foretold', name: 'Foretold', source: c.id });
  const spell = actionsFor(e, c).find(a => a.spell === 'sleep')!;
  expect(spell.preview!(zombie)).toMatchObject({ odds: [0, 0, 1], incapacitation: { immune: 'Immune to mental effects' } });
  expect(spell.preview!(wight).incapacitation?.immune).toBe('Immune to sleep');
  const { events } = act(e, c, spell.id, { point: zombie.pos });
  expect(events.filter(ev => ev.t === 'log' && ev.text.includes('Will save'))).toHaveLength(1);
  expect(zombie.effects.map(f => f.id)).toEqual(['foretold']);
  expect(condition(wight, 'unconscious')).toBe(0);
  expect(condition(rival, 'unconscious')).toBe(1);
  expect(dice.left).toBe(0);
});

test('a mindless creature can see Dizzying Colors, a blinded creature and an ooze cannot', () => {
  const c = wizard(), zombie = foe('zombie-shambler'), blind = foe('cultist', 1), ooze = foe('sewer-ooze', 2);
  const dice = new LoadedDice([d20(9)]);
  const e = arena([[c, 4, 5], [zombie, 5, 5], [blind, 6, 5], [ooze, 7, 5]], dice);
  drive(e.afflict(blind, 'blinded', 1, c));
  const focus = actionsFor(e, c).find(a => a.id === push)!;
  expect(focus.aim.kind === 'creature' && focus.aim.why(zombie)).toBe('Immune to mental effects');
  act(e, c, push, target(zombie));
  expect(c.caster!.focus).toBe(1);
  expect(c.turn.actions).toBe(3);
  const { events } = act(e, c, colors, { point: zombie.pos });
  expect(events.filter(ev => ev.t === 'log' && ev.text.includes('Immune to visual effects'))).toHaveLength(2);
  expect(condition(zombie, 'stunned')).toBe(1);
  expect(condition(blind, 'stunned')).toBe(0);
  expect(ooze.effects).toEqual([]);
});

test('saving against another flash does not shorten the previous ten-turn dazzle', () => {
  const c = wizard(4), rival = foe('cultist');
  rival.duty = 'guard';
  const e = arena([[c, 5, 5], [rival, 6, 5]], new LoadedDice([d20(20), d20(1), d20(10), d20(16)]));
  const advance = playTurns(e, c);
  advance();
  for (const remaining of [10, 9]) {
    advance({ action: colors, target: { point: rival.pos } });
    expect(rival.effects.find(f => f.id === 'dazzled')?.expires?.turns).toBe(remaining);
    expect(condition(rival, 'blinded')).toBe(remaining === 10 ? 1 : 0);
    advance({ action: 'end' });
    expect(rival.turn.actions).toBe(remaining === 10 ? 2 : 3);
  }
  expect(c.caster!.spent).toEqual(['dizzying-colors', 'dizzying-colors']);
});

test('critical Dizzying Colors costs the entire turn including bonus actions, then blindness lasts ten turns', () => {
  const c = wizard(), rival = foe('cultist');
  rival.duty = 'guard';
  rival.feats.add('through-service');
  const e = arena([[c, 5, 5], [rival, 6, 5]], new LoadedDice([d20(20), d20(1), d20(1)]));
  e.round = 0;
  e.apply(rival, { id: 'encore', name: 'Encore', source: rival.id });
  const advance = playTurns(e, c);
  advance();
  advance({ action: colors, target: { point: rival.pos } });
  expect(canAct(rival)).toBe(false);
  expect(e.canReact(rival)).toBe(false);
  expect(condition(rival, 'dazzled')).toBe(0);
  for (let turn = 1; turn <= 10; turn++) {
    advance({ action: 'end' });
    expect(condition(rival, 'blinded')).toBe(turn === 10 ? 0 : 1);
    expect(canAct(rival)).toBe(true);
    if (turn === 1) expect(rival.turn.actions).toBe(0);
    if (turn === 2) expect(rival.turn.actions).toBe(4);
  }
});

test('a wizard angles the cone away from a friend while catching three mindless enemies', () => {
  const c = toCreature({ ...mentalist(1), cantrips: ['daze', 'light', 'void-warp', 'frostbite', 'shield'] });
  const ally = hero('maren'), z = foe('zombie-shambler'), skull = foe('skeleton-guard', 1), third = foe('plague-zombie', 2);
  const e = arena([[c, 4, 5], [ally, 5, 6], [z, 5, 5], [skull, 6, 5], [third, 7, 5]]);
  const command = decide(e, c);
  expect(command.action).toBe(colors);
  const a = actionsFor(e, c).find(a => a.id === command.action)!;
  const cells = areaCells(e, c, a.aim, command.target!.point);
  expect(caughtIn(e, c, SPELLS[a.spell!]!, a.aim, cells)).toEqual({ friends: [], foes: [z, skull, third] });
});

test.each([true, false])('a saved mentalist turn keeps its original spell rank and dice · modern %s', modern => {
  const { incapacitation, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(modern && { incapacitation }), scene: 'metro', time: 'night', seed: 3, challenge: 'easy',
    party: [{ build: mentalist(3), at: { x: 9, y: 6 } }],
    foes: [{ id: 'wight', at: { x: 9, y: 5 } }, { id: 'sewer-ooze', at: { x: 9, y: 4 } }],
  }, [{ action: colors, target: { point: { x: 9, y: 5 } } }]);
  const copy = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, copy]) {
    const wight = t.e.get('foe-0');
    expect(condition(wight, 'blinded')).toBe(modern ? 1 : 0);
    expect(condition(wight, 'dazzled')).toBe(1);
    expect(t.e.get('foe-1').effects).toEqual([]);
    expect(t.heroes[0]!.turn.actions).toBe(1);
  }
  expect(copy.mark).toBe(line.mark);
  expect(copy.save()).toEqual(line.save());
});
