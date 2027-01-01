import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed, strikePreview } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import { condition, type Creature } from '../../src/rules/creature';
import type { Encounter } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { checkSleep, sleeping } from '../../src/rules/sleep';
import { hideChecks, seekScan } from '../../src/rules/stealth';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const target = (c: Creature) => ({ creatures: [c.id] });
const spell = 'cast:guidance:0';
const guided = (c: Creature) => c.effects.some(f => f.id === 'guidance');
const cast = (e: Encounter, caster: Creature, ally = caster) => act(e, caster, spell, target(ally));

test('the recipient can decline before rolling and accept later without actions or a reaction', () => {
  const c = hero('fizzwick'), ally = hero('maren'), enemy = foe('wolf');
  const dice = new LoadedDice([d20(8), d20(9)]);
  const e = arena([[c, 5, 4], [ally, 5, 5], [enemy, 6, 5]], dice);
  cast(e, c, ally);
  ally.reaction = false;
  const skill = drive(e.skillCheck(ally, 'athletics', 9 + ally.skills.athletics), ask => {
    expect(ask).toMatchObject({ id: ally.id, name: 'Guidance', prompt: expect.stringContaining('Fizzwick the Loud’s next turn') });
    expect(dice.left).toBe(2);
    return false;
  });
  expect(skill.result.degree).toBe(1);
  expect(skill.result.detail).not.toContain('guidance');
  expect(guided(ally)).toBe(true);
  const save = drive(e.save(ally, 'ref', 10 + ally.saves.ref, [], enemy), ask => {
    expect(ask).toMatchObject({ id: ally.id, name: 'Guidance', prompt: expect.stringContaining('Reflex save') });
    expect(dice.left).toBe(1);
    return true;
  });
  expect(save.result).toBe(2);
  expect(dice.left).toBe(0);
  expect(guided(ally)).toBe(false);
  expect(ally.reaction).toBe(false);
  expect(ally.turn.actions).toBe(3);
  expect(c.turn.actions).toBe(2);
});

test('once per recipient across all casters, including a spell still waiting for a roll', () => {
  const a = hero('brannoch'), b = hero('fizzwick'), f = foe('imp');
  const e = arena([[a, 4, 4], [b, 4, 5], [f, 4, 6]]);
  const action = () => actionsFor(e, b).find(x => x.id === spell)!;
  cast(e, a, b);
  expect(action().blocked).toBeNull();
  expect(aimed(e, b, action(), target(b))).toBe(false);
  expect(aimed(e, b, action(), target(a))).toBe(true);
  cast(e, b);
  expect(b.turn.actions).toBe(3);
  expect(b.effects.find(x => x.id === 'guidance')?.source).toBe(a.id);
  drive(e.skillCheck(b, 'performance', 15));
  expect(aimed(e, b, action(), target(b))).toBe(false);
  cast(e, b, a);
  expect(action()).toMatchObject({ blocked: 'Everyone has had Guidance this fight', badge: 'Spent' });
  expect(b.turn.actions).toBe(2);
});

test('Fortitude, Reflex, Will, Athletics and Perception DCs never borrow the roll bonus', () => {
  const c = hero('brannoch'), f = foe('orc-veteran');
  const e = arena([[c, 5, 5], [f, 6, 5]]);
  drive(e.afflict(f, 'grabbed', 1, c));
  const defenses = () => {
    const acts = actionsFor(e, f);
    return [e.socialCheck(f, c, 'intimidation').dc, e.socialCheck(f, c, 'deception').dc,
      acts.find(x => x.id === 'trip')!.preview!(c).dc, acts.find(x => x.id === 'grapple')!.preview!(c).dc,
      acts.find(x => x.id === 'escape')!.desc];
  };
  const before = defenses();
  cast(e, c);
  expect(defenses()).toEqual(before);
  for (const save of ['fort', 'ref', 'will'] as const) expect(e.saveMods(c, save, []).total).toBe(1);
  expect(guided(c)).toBe(true);
});

test.each([true, false])('Bless on an attack preserves Guidance for a skill in either cast order · bless first %s', first => {
  const c = hero('brannoch'), f = foe('wolf');
  const e = arena([[c, 5, 5], [f, 6, 5]], new LoadedDice([d20(1), d20(9)]));
  if (first) act(e, c, 'cast:bless:0');
  cast(e, c);
  if (!first) act(e, c, 'cast:bless:0');
  expect(strikePreview(e, c, c.attacks[0]!, f).notes).toEqual(['+1 bless']);
  expect(drive(e.strike(c, c.attacks[0]!, f)).asks).toEqual([]);
  expect(guided(c)).toBe(true);
  const check = drive(e.skillCheck(c, 'medicine', c.skills.medicine + 10));
  expect(check.result.degree).toBe(2);
  expect(check.result.detail).toContain('+1 guidance');
  expect(guided(c)).toBe(false);
});

test('Courageous Anthem helps fear saves but leaves Guidance for a different Will save', () => {
  const c = hero('fizzwick'), f = foe('imp');
  const e = arena([[c, 5, 5], [f, 6, 5]], new LoadedDice([d20(9), d20(9)]));
  cast(e, c);
  act(e, c, 'cast:courageous-anthem:0');
  const dc = c.saves.will + 10;
  const fear = drive(e.save(c, 'will', dc, ['fear'], f));
  expect(fear.asks).toEqual([]);
  expect(fear.result).toBe(2);
  expect(guided(c)).toBe(true);
  expect(drive(e.save(c, 'will', dc, [], f)).result).toBe(2);
  expect(guided(c)).toBe(false);
});

test('Weapon Surge wins the status bonus in the forecast and on the actual Strike', () => {
  const c = toCreature({ ...PREMADES[2]!, subclass: 'cloistered', domain: 'zeal', armor: 'clothing', hands: { main: 'mace' } });
  const f = foe('wolf'), e = arena([[c, 5, 5], [f, 6, 5]], new LoadedDice([d20(1)]));
  cast(e, c);
  act(e, c, 'cast:weapon-surge:0');
  const preview = strikePreview(e, c, c.attacks[0]!, f);
  expect(preview.notes).toEqual(['+1 weapon surge']);
  const strike = drive(e.strike(c, c.attacks[0]!, f));
  expect(strike.asks).toEqual([]);
  expect(strike.events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('+1 weapon surge') }));
  expect(guided(c)).toBe(true);
  expect(strikePreview(e, c, c.attacks[0]!, f).notes).toContain('+1 guidance');
});

test('a failed visibility check in a pair leaves Guidance for the second attack roll', () => {
  const c = hero('grukka'), priest = hero('brannoch'), f = foe('wolf');
  const dice = new LoadedDice([d20(1), d20(10), d20(1)]);
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 5, 4]], dice);
  cast(e, priest, c);
  act(e, c, 'hunt-prey', target(f));
  const pair = actionsFor(e, c).find(a => a.id === 'twin-takedown')!;
  expect(pair.preview!(f).also).toBe('Then Hatchet at 55%');
  drive(e.afflict(c, 'dazzled', 1, f));
  const result = act(e, c, pair.id, target(f), () => {
    expect(dice.left).toBe(1);
    return true;
  });
  expect(result.asks).toHaveLength(1);
  expect(result.events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('−2 multiple attacks, +1 guidance') }));
  expect(guided(c)).toBe(false);
});

test.each([true, false])('one choice before a spell attack · take Guidance %s', take => {
  const c = hero('ilyrene'), priest = hero('brannoch'), f = foe('wolf');
  const dice = new LoadedDice([[2, 4], [2, 4], d20(1)]);
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 6, 4]], dice);
  cast(e, priest, c);
  const fire = actionsFor(e, c).find(a => a.spell === 'ignition')!;
  expect(fire.preview!(f).notes).toContain('+1 guidance');
  const { asks, events } = act(e, c, fire.id, target(f), () => take);
  expect(asks).toMatchObject([{ name: 'Guidance', prompt: expect.stringContaining('Ignition against Wolf') }]);
  expect(events.some(x => x.t === 'log' && x.detail?.includes('+1 guidance'))).toBe(take);
  expect(guided(c)).toBe(!take);
  expect(dice.left).toBe(0);
});

test.each([true, false])('one choice for the entire Seek cone · take Guidance %s', take => {
  const c = hero('grukka'), priest = hero('brannoch'), a = foe('cultist'), b = foe('cultist', 1);
  const dice = new LoadedDice([d20(20), d20(20), d20(9)]);
  const e = arena([[c, 6, 6], [priest, 6, 5], [a, 12, 6], [b, 11, 8]], dice);
  cast(e, priest, c);
  e.lighting.dim = true;
  c.vision = 'normal';
  for (const f of [a, b]) act(e, f, 'hide');
  expect(seekScan(e, c, a.pos).checks.map(x => x.bonus)).toEqual([7, 7]);
  const { asks, events } = act(e, c, 'seek', { point: a.pos }, () => take);
  expect(asks).toMatchObject([{ name: 'Guidance', prompt: expect.stringContaining('shared roll') }]);
  expect([a, b].map(f => e.hiddenFrom(f, c))).toEqual([!take, !take]);
  expect(events.some(x => x.t === 'log' && x.detail?.includes('+1 guidance'))).toBe(take);
  expect(guided(c)).toBe(!take);
  expect(dice.left).toBe(0);
});

test.each([true, false])('one choice for Hide even with different cover bonuses · take Guidance %s', take => {
  const c = hero('pip'), priest = hero('brannoch'), a = foe('cultist'), b = foe('cultist', 1);
  const dice = new LoadedDice([d20(5)]);
  const e = arena([[c, 5, 5], [priest, 4, 4], [a, 9, 5], [b, 5, 9]], dice);
  cast(e, priest, c);
  e.grid.at({ x: 6, y: 5 })!.cover = true;
  drive(e.afflict(b, 'dazzled', 1, c));
  expect(hideChecks(e, c).map(x => x.bonus)).toEqual([9, 7]);
  const { asks, events } = act(e, c, 'hide', undefined, () => take);
  expect(asks).toHaveLength(1);
  expect([a, b].map(f => e.hiddenFrom(c, f))).toEqual([take, false]);
  expect(events.some(x => x.t === 'log' && x.detail?.includes('+1 guidance'))).toBe(take);
  expect(guided(c)).toBe(!take);
  expect(dice.left).toBe(0);
});

test('a Perception check can wake a guided ally but deep sleep has no roll or prompt', () => {
  const c = hero('maren'), priest = hero('brannoch'), f = foe('cultist');
  const dice = new LoadedDice([d20(18 - c.perception)]);
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 6, 4]], dice);
  cast(e, priest, c);
  e.apply(c, { id: 'asleep', name: 'Asleep', source: f.id, condition: { id: 'unconscious', value: 1 },
    note: 'deep', expires: { when: 'end', who: c.id, turns: 1 } });
  expect(drive(checkSleep(e, c)).asks).toEqual([]);
  expect(guided(c)).toBe(true);
  c.effects.find(x => x.id === 'asleep')!.note = 'light';
  expect(drive(checkSleep(e, c)).asks).toMatchObject([{ name: 'Guidance' }]);
  expect(guided(c)).toBe(false);
  expect(sleeping(c)).toBe(false);
  expect(dice.left).toBe(0);
});

test('Guidance can change a Monster Hunter identification without spending the waiting Hero Point', () => {
  const c = toCreature({ ...PREMADES[4]!, classFeats: ['monster-hunter'] });
  const priest = hero('brannoch'), f = foe('wolf');
  const dice = new LoadedDice([d20(10)]);
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 5, 4]], dice);
  cast(e, priest, c);
  act(e, c, 'hero-point');
  const { asks, events } = act(e, c, 'hunt-prey', target(f));
  expect(asks).toMatchObject([{ name: 'Guidance' }]);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Nature · d20 10 +4 (+1 guidance) = 15 vs 15' }));
  expect(f.effects.some(x => x.name === 'Weak Will')).toBe(true);
  expect(c.effects.map(x => x.id)).toEqual(['inspired']);
  expect(dice.left).toBe(0);
});

test('an unarmed Escape check leaves the bonus for a skill check', () => {
  const c = hero('maren'), priest = hero('brannoch'), f = foe('orc-veteran');
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 5, 4]], new LoadedDice([d20(12), d20(8)]));
  c.skills.athletics = c.skills.acrobatics = 0;
  cast(e, priest, c);
  drive(e.afflict(c, 'grabbed', 1, f));
  const result = act(e, c, 'escape');
  expect(result.asks).toEqual([]);
  expect(result.events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('Unarmed · d20 12') }));
  expect(guided(c)).toBe(true);
  expect(drive(e.skillCheck(c, 'medicine', 15)).asks).toMatchObject([{ name: 'Guidance' }]);
  expect(guided(c)).toBe(false);
});

test('a declined Escape uses the original multiple attack penalty and keeps Guidance', () => {
  const c = hero('pip'), priest = hero('brannoch'), f = foe('orc-veteran');
  const e = arena([[c, 4, 4], [priest, 4, 3], [f, 5, 4]], new LoadedDice([d20(9)]));
  c.turn.attacks = 1;
  c.skills.acrobatics = 12;
  f.skills.athletics = 7;
  cast(e, priest, c);
  drive(e.afflict(c, 'grabbed', 1, f));
  const result = act(e, c, 'escape', undefined, () => false);
  expect(result.asks).toMatchObject([{ name: 'Guidance', prompt: expect.stringContaining('Acrobatics · +7 → +8 vs DC 17') }]);
  expect(result.events).toContainEqual(expect.objectContaining({ detail: 'Acrobatics · d20 9 +12 (−5 multiple attacks) = 16 vs 17' }));
  expect(condition(c, 'grabbed')).toBe(1);
  expect(guided(c)).toBe(true);
});

test('a Hero Point still uses two dice, with one decision about the bonus beforehand', () => {
  const c = hero('fizzwick'), f = foe('wolf'), dice = new LoadedDice([d20(1), d20(9)]);
  const e = arena([[c, 4, 4], [f, 5, 4]], dice);
  cast(e, c);
  act(e, c, 'hero-point');
  const { asks, result } = drive(e.skillCheck(c, 'performance', c.skills.performance + 10), () => {
    expect(dice.left).toBe(2);
    return true;
  });
  expect(asks).toHaveLength(1);
  expect(result).toMatchObject({ degree: 2, die: 9 });
  expect(c.effects).toEqual([]);
  expect(dice.left).toBe(0);
});

const self = { action: spell, target: { creatures: ['fizzwick'] } };
const strike = { action: 'strike:main:rapier', target: { creatures: ['foe-0'] } };
function opening(current: boolean) {
  const { guidance, ...prior } = FIGHT_RULES;
  return new Timeline({
    ...prior, ...(current && { guidance }), scene: 'metro', time: 'night', seed: 3, challenge: 'normal',
    party: [{ build: PREMADES.find(x => x.id === 'fizzwick')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 5 } }],
  }, [{ action: 'cast:courageous-anthem:0' }, self]);
}

function answer(t: Timeline, choice: Parameters<Timeline['answer']>[0]) {
  expect(t.canAnswer(choice)).toBe(true);
  t.answer(choice);
  while ('event' in t.step) t.proceed();
}

test.each([true, false])('a saved Guidance decision resumes on the same die · use it %s', take => {
  const t = opening(true);
  expect(t.canAnswer(self)).toBe(false);
  answer(t, strike);
  expect(t.step).toMatchObject({ ask: { kind: 'turn' } });
  answer(t, { action: 'end' });
  expect(t.step).toMatchObject({ ask: { id: 'fizzwick', name: 'Guidance', prompt: expect.stringContaining('Reflex save') } });
  const copy = Timeline.resume(structuredClone(t.save()));
  expect(copy.step).toEqual(t.step);
  expect(copy.mark).toBe(t.mark);
  expect(copy.canAnswer(self)).toBe(false);
  for (const run of [t, copy]) {
    answer(run, take);
    const c = run.heroes[0]!;
    expect(c.maxHp - c.hp).toBe(take ? 3 : 8);
    expect(run.e.round).toBe(2);
    expect(guided(c)).toBe(false);
    expect(run.canAnswer(self)).toBe(false);
  }
  expect(copy.save()).toEqual(t.save());
  expect(Timeline.resume(structuredClone(t.save())).save()).toEqual(t.save());
});

test.each([true, false])('a dead bard’s turn still counts down Guidance and Anthem · current %s', current => {
  const { effectDuration, ...prior } = FIGHT_RULES;
  const t = new Timeline({
    ...prior, ...(current && { effectDuration }), scene: 'metro', time: 'night', seed: 3, challenge: 'normal',
    party: [{ build: PREMADES[5]!, at: { x: 9, y: 6 }, state: { hp: 1, wounded: 3, heroPoints: 0 } },
      { build: PREMADES[0]!, at: { x: 9, y: 10 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 5 } }],
  }, [{ action: 'cast:courageous-anthem:0' }, { action: spell, target: { creatures: ['maren'] } }, { action: 'end' }]);
  expect(t.e.get('fizzwick').dead).toBe(true);
  expect(t.step).toMatchObject({ ask: { kind: 'turn', id: 'maren' } });
  expect(t.e.get('maren').effects.map(x => x.id)).toEqual(['anthem', 'guidance']);
  const copy = Timeline.resume(structuredClone(t.save()));
  for (const run of [t, copy]) {
    answer(run, { action: 'end' });
    expect(run.e.round).toBe(2);
    expect(run.step).toMatchObject({ ask: { id: 'maren' } });
    expect(run.e.get('maren').effects.map(x => x.id)).toEqual(current ? [] : ['anthem', 'guidance']);
    expect(run.e.get('maren').used.has('guidance')).toBe(true);
  }
  expect(copy.save()).toEqual(t.save());
});

test('a fallen bard’s Lingering Composition ticks once per round independently of Guidance', () => {
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 47, challenge: 'normal',
    party: [{ build: PREMADES[5]!, at: { x: 9, y: 6 }, state: { hp: 1, wounded: 3, heroPoints: 0 } },
      { build: { ...PREMADES[0]!, level: 7 }, at: { x: 9, y: 10 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 5 } }],
  }, [{ action: 'cast:lingering-composition:0' }, { action: 'cast:courageous-anthem:0' },
    { action: spell, target: { creatures: ['maren'] } }, { action: 'end' }]);
  expect(t.e.get('fizzwick').dead).toBe(true);
  const ally = t.e.get('maren');
  for (const turns of [3, 2, 1, 0]) {
    expect(t.step).toMatchObject({ ask: { id: 'maren', kind: 'turn' } });
    expect(ally.effects.find(f => f.id === 'anthem')?.expires?.turns ?? 0).toBe(turns);
    expect(guided(ally)).toBe(turns === 3);
    expect(Timeline.resume(structuredClone(t.save())).e.get('maren').effects).toEqual(ally.effects);
    if (turns) answer(t, { action: 'end' });
  }
});

test('older recordings keep the original passive bonus and do not add a decision', () => {
  const t = opening(false);
  expect(t.canAnswer(self)).toBe(true);
  expect(t.e.mods(t.heroes[0]!, 'fort').total).toBe(1);
  answer(t, strike);
  expect(guided(t.heroes[0]!)).toBe(false);
  answer(t, { action: 'end' });
  expect(t.step).toMatchObject({ ask: { kind: 'turn' } });
  expect(t.heroes[0]!.maxHp - t.heroes[0]!.hp).toBe(8);
  expect(Timeline.resume(structuredClone(t.save())).save()).toEqual(t.save());
});
