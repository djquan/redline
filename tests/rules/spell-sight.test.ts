import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { type Creature, condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const wizard = PREMADES.find(b => b.id === 'ilyrene')!;
const at = (...targets: Creature[]) => ({ creatures: targets.map(t => t.id) });

function bench(...rolls: [number, number][]) {
  const c = hero('ilyrene'), hidden = foe('cultist'), visible = foe('cultist', 1);
  const dice = new LoadedDice([d20(20), ...rolls]);
  const e = arena([[c, 4, 4], [hidden, 8, 4], [visible, 4, 8]], dice);
  e.grid.at({ x: 7, y: 4 })!.cover = true;
  act(e, hidden, 'hide');
  expect(e.hiddenFrom(hidden, c)).toBe(true);
  const spell = (id: string, form = 0) => actionsFor(e, c).find(x => x.id === `cast:${id}:${form}`)!;
  return { c, hidden, visible, e, dice, spell };
}

test.each([true, false])('every sight and Will roll agrees with the Fear forecast · Whisper Elf %s', keen => {
  let crit = 0, failure = 0, misses = 0;
  const dc = keen ? 9 : 11;
  const forecast = bench();
  if (!keen) forecast.c.feats.delete('whisper-elf');
  const preview = forecast.spell('fear').preview!(forecast.hidden);
  expect(preview.notes).toContain(`Hidden · DC ${dc} flat check · ${(dc - 1) * 5}% go wide`);
  for (let flat = 1; flat <= 20; flat++) for (let will = 1; will <= 20; will++) {
    const { e, c, hidden, dice } = bench(d20(flat), d20(will));
    if (!keen) c.feats.delete('whisper-elf');
    const { events } = act(e, c, 'cast:fear:0', at(hidden));
    const frightened = condition(hidden, 'frightened');
    if (frightened === 3) crit++;
    if (frightened === 2) failure++;
    if (flat < dc) {
      misses++;
      expect(frightened).toBe(0);
      expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [] }));
    }
    expect(dice.left).toBe(Number(flat < dc));
    expect(c.caster!.spent).toEqual(['fear']);
    expect(c.turn.actions).toBe(1);
    expect(e.hiddenFrom(hidden, c)).toBe(true);
  }
  expect(preview.odds[0]).toBeCloseTo(crit / 400);
  expect(preview.odds[1]).toBeCloseTo(failure / 400);
  expect(preview.odds[2]).toBeCloseTo(1 - (failure + crit) / 400);
  expect(preview.missed).toBeCloseTo(misses / 400);
});

test.each([true, false])('an arc missing one target still reaches the other · hidden first %s', first => {
  const { e, c, hidden, visible, spell, dice } = bench(d20(8), [2, 4], [3, 4], d20(1));
  const arc = spell('electric-arc');
  expect(arc.preview!(hidden).missed).toBeCloseTo(0.4);
  expect(arc.preview!(visible).missed).toBeUndefined();
  const { events } = act(e, c, arc.id, first ? at(hidden, visible) : at(visible, hidden));
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [visible.id] }));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Hidden · flat check 8 vs 9' }));
  expect(hidden.hp).toBe(hidden.maxHp);
  expect(visible.hp).toBe(visible.maxHp - 10);
  expect(dice.left).toBe(0);
});

test('dazzled and hidden use the harder check once per target, and a completely lost arc rolls no damage', () => {
  const { e, c, hidden, visible, dice } = bench(d20(8), d20(2));
  drive(e.afflict(c, 'dazzled', 1, visible));
  const { events } = act(e, c, 'cast:electric-arc:0', at(hidden, visible));
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [] }));
  expect(events.filter(x => x.t === 'float' && x.text === 'Miss')).toHaveLength(2);
  expect([hidden.hp, visible.hp]).toEqual([hidden.maxHp, visible.maxHp]);
  expect(dice.left).toBe(0);
});

test('a cone catches a hidden foe without a flat check, even if the caster is blinded', () => {
  const { e, c, hidden, spell, dice } = bench([2, 6], [3, 6], d20(1));
  c.pos = { x: 5, y: 4 };
  drive(e.afflict(c, 'blinded', 1, hidden));
  const cone = spell('breathe-fire');
  expect(e.flatDc(c, hidden)).toBe(9);
  expect(cone.preview!(hidden).missed).toBeUndefined();
  const { events } = act(e, c, cone.id, { point: { x: 6, y: 4 } });
  expect(events.some(x => x.t === 'log' && x.detail?.includes('flat check'))).toBe(false);
  expect(hidden.hp).toBe(hidden.maxHp - 10);
  expect(dice.left).toBe(0);
});

test('Force Barrage requires sight, Force Bolt spends focus and can miss a hidden foe', () => {
  const { e, c, hidden, visible, dice, spell } = bench(d20(8));
  const volley = spell('force-barrage', 1);
  expect(volley.aim.kind === 'creature' && volley.aim.why(hidden)).toBe('Force Barrage needs a visible target');
  expect(act(e, c, volley.id, at(visible, hidden)).events).toEqual([]);
  expect(c.caster!.spent).toEqual([]);
  expect(c.turn.actions).toBe(3);
  const bolt = spell('force-bolt');
  expect(bolt.effect!(hidden)).not.toContain('Never misses');
  const focus = c.caster!.focus;
  act(e, c, bolt.id, at(hidden));
  expect(c.caster!.focus).toBe(focus - 1);
  expect(c.turn.actions).toBe(2);
  expect(hidden.hp).toBe(hidden.maxHp);
  drive(e.afflict(c, 'blinded', 1, visible));
  expect(act(e, c, volley.id, at(visible)).events).toEqual([]);
  expect(dice.left).toBe(0);
});

test.each([true, false])('three shards aimed at two concealed foes keep their assignments · first missed %s', first => {
  const c = hero('ilyrene'), a = foe('cultist'), b = foe('cultist', 1);
  const dice = new LoadedDice([d20(first ? 2 : 3), d20(first ? 3 : 2), [4, 4], [2, 4]]);
  const e = arena([[c, 3, 3], [a, 6, 3], [b, 3, 6]], dice);
  drive(e.afflict(c, 'dazzled', 1, a));
  const { events } = act(e, c, 'cast:force-barrage:2', at(a, b));
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: first ? [b.id] : [a.id, a.id] }));
  expect(a.maxHp - a.hp).toBe(first ? 0 : 8);
  expect(b.maxHp - b.hp).toBe(first ? 5 : 0);
  expect(dice.left).toBe(Number(first));
  expect(c.caster!.spent).toEqual(['force-barrage']);
});

test('a failed check loses all three shards assigned to one foe', () => {
  const c = hero('ilyrene'), x = foe('cultist');
  const e = arena([[c, 3, 3], [x, 6, 3]], new LoadedDice([d20(2)]));
  drive(e.afflict(c, 'dazzled', 1, x));
  const { events } = act(e, c, 'cast:force-barrage:2', at(x, x, x));
  expect(events.filter(ev => ev.t === 'log' && ev.detail?.includes('flat check'))).toHaveLength(1);
  expect(x.hp).toBe(x.maxHp);
  expect(c.turn.actions).toBe(0);
});

test('a targeted Heal can miss an ally and spend the font without granting Shared Light', () => {
  const c = hero('brannoch'), ally = hero('maren');
  const e = arena([[c, 3, 3], [ally, 3, 4]], new LoadedDice([d20(4), [4, 8]]));
  c.feats.add('shared-light');
  drive(e.afflict(c, 'dazzled', 1, ally));
  c.hp = ally.hp = 1;
  act(e, c, 'cast:heal:1', at(ally));
  expect([c.hp, ally.hp]).toEqual([1, 1]);
  expect(c.caster!.font!.left).toBe(3);
  act(e, c, 'cast:heal:0', at(c));
  expect([c.hp, ally.hp]).toEqual([5, 1]);
});

test('an emanation heals both allies with one roll even in dim light', () => {
  const c = hero('brannoch'), ally = hero('maren');
  const e = arena([[c, 3, 3], [ally, 3, 4]], new LoadedDice([[7, 8]]));
  e.lighting.dim = true;
  c.vision = 'normal';
  c.hp = ally.hp = 1;
  expect(e.flatDc(c, ally)).toBe(5);
  act(e, c, 'cast:heal:2');
  expect([c.hp, ally.hp]).toEqual([8, 8]);
});

test('a lost Guidance leaves the recipient eligible for a later cast', () => {
  const c = hero('brannoch'), ally = hero('maren');
  const e = arena([[c, 3, 3], [ally, 3, 4]], new LoadedDice([d20(4), d20(5)]));
  drive(e.afflict(c, 'dazzled', 1, ally));
  act(e, c, 'cast:guidance:0', at(ally));
  expect(ally.used.has('guidance')).toBe(false);
  act(e, c, 'cast:guidance:0', at(ally));
  expect(ally.used.has('guidance')).toBe(true);
  expect(c.turn.actions).toBe(1);
});

test('Counterpoint still starts an anthem when every target of Miss a Beat is lost', () => {
  const c = toCreature({ ...PREMADES.find(b => b.id === 'fizzwick')!, level: 7 }), target = foe('cultist');
  c.feats.add('counterpoint');
  const e = arena([[c, 4, 4], [target, 4, 7]], new LoadedDice([d20(1)]));
  drive(e.afflict(c, 'dazzled', 1, target));
  act(e, c, 'cast:miss-a-beat:0', at(target));
  expect(c.effects.find(x => x.id === 'anthem')?.expires?.turns).toBe(2);
  expect(target.hp).toBe(target.maxHp);
  expect(c.used.has('miss-a-beat')).toBe(true);
});

test('Sure Strike does not help a save spell or get spent on it', () => {
  const { c, hidden, e, spell, dice } = bench(d20(1));
  c.caster!.spells.push('sure-strike');
  act(e, c, 'cast:sure-strike:0');
  expect(spell('fear').preview!(hidden).missed).toBeCloseTo(0.4);
  act(e, c, 'cast:fear:0', at(hidden));
  expect(condition(hidden, 'frightened')).toBe(0);
  expect(c.effects.some(f => f.id === 'sure-strike')).toBe(true);
  expect(dice.left).toBe(0);
});

test.each([true, false])('a spell attack checks sight exactly once unless protected by Sure Strike · %s', sure => {
  const { c, hidden, e, spell, dice } = bench([2, 6], [3, 6], d20(1), d20(20));
  if (sure) {
    c.caster!.spells.push('sure-strike');
    act(e, c, 'cast:sure-strike:0');
  }
  const projectile = spell('telekinetic-projectile');
  expect(projectile.preview!(hidden).notes.some(x => x.includes('flat check'))).toBe(!sure);
  act(e, c, projectile.id, at(hidden));
  expect(c.turn.attacks).toBe(1);
  expect(hidden.maxHp - hidden.hp).toBe(sure ? 10 : 0);
  expect(c.effects.some(f => f.id === 'sure-strike')).toBe(false);
  expect(dice.left).toBe(Number(!sure));
});

test.each([4, 5])('Fire Ray burns the ground on an ordinary miss only after reaching the target · %i', die => {
  const c = toCreature({ ...PREMADES.find(b => b.id === 'brannoch')!, subclass: 'cloistered', domain: 'fire', armor: 'clothing' });
  const x = foe('cultist');
  const dice = new LoadedDice([[1, 6], [1, 6], d20(die), d20(x.ac - c.caster!.attack - 1)]);
  const e = arena([[c, 3, 4], [x, 6, 4]], dice);
  drive(e.afflict(c, 'dazzled', 1, x));
  const { events } = act(e, c, 'cast:fire-ray:0', at(x));
  expect(events).toContainEqual(expect.objectContaining({ detail: `dazzled · flat check ${die} vs 5` }));
  expect(e.rayFires.map(f => f.cells)).toEqual(die === 5 ? [['6,4']] : []);
  expect(x.hp).toBe(x.maxHp);
  expect(c.caster!.focus).toBe(0);
  expect(c.turn.attacks).toBe(1);
  expect(dice.left).toBe(Number(die === 4));
});

test('a one-action caster chooses a clear shot over an equally close hidden foe', () => {
  const { c, e, visible, hidden } = bench();
  c.turn.actions = 1;
  expect(e.gap(c, hidden)).toBe(e.gap(c, visible));
  expect(decide(e, c)).toEqual({ action: 'cast:force-barrage:0', target: at(visible) });
  c.caster!.spent.push('force-barrage');
  expect(decide(e, c)).toEqual({ action: 'cast:force-bolt:0', target: at(visible) });
});

test.each([false, true])('a saved Fear cast uses the original sight rule and RNG stream · modern %s', modern => {
  const { spellSight, ...old } = FIGHT_RULES;
  const fight = new Timeline({
    ...old, ...(modern && { spellSight }), challenge: 'easy', seed: 9, scene: 'metro', time: 'night',
    party: [{ build: wizard, at: { x: 7, y: 5 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 } }],
  });
  while ('event' in fight.step) fight.proceed();
  const target = fight.e.get('foe-0'), c = fight.heroes[0]!;
  const preview = actionsFor(fight.e, c).find(a => a.spell === 'fear')!.preview!(target);
  expect(preview.odds[0] + preview.odds[1]).toBeCloseTo(modern ? 0.30 : 0.50);
  expect(fight.canAnswer({ action: 'cast:force-barrage:0', target: at(target) })).toBe(!modern);
  fight.answer({ action: 'cast:fear:0', target: at(target) });
  const copy = Timeline.resume(structuredClone(fight.save()));
  while ('event' in fight.step) fight.proceed();
  while ('event' in copy.step) copy.proceed();
  expect(condition(target, 'frightened')).toBe(modern ? 0 : 2);
  expect(copy.mark).toBe(fight.mark);
  expect(copy.e.get('foe-0').effects).toEqual(target.effects);
  expect(copy.save()).toEqual(fight.save());
});
