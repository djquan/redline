import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, quickStrikes, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { type Creature, freshTurn } from '../../src/rules/creature';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { Encounter } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { runeOn } from '../../src/rules/weapon-spells';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const main = 'cast:runic-weapon:0', off = 'cast:runic-weapon:1';
const target = (c: Creature) => ({ creatures: [c.id] });
const build = (id: string, level = 1) => ({ ...PREMADES.find(b => b.id === id)!, level });
const caster = (level = 1) => toCreature(build('brannoch', level));
const forms = (e: Encounter, c: Creature) => actionsFor(e, c).filter(a => a.spell === 'runic-weapon');
const attack = (e: Encounter, c: Creature, id: string) => actionsFor(e, c).find(a => a.id === 'strike:' + id)!;

test.each([
  [1, 1, 1, 2], [4, 1, 1, 2], [5, 5, 1, 2], [8, 1, 1, 2], [9, 9, 1, 3], [10, 1, 1, 2],
  [11, 1, 2, 3], [16, 9, 2, 3], [17, 1, 3, 4],
])('caster level %i and ally level %i give +%i item to hit and %i total dice', (level, allyLevel, power, count) => {
  const c = caster(level), m = toCreature(build('maren', allyLevel)), wolf = foe('wolf');
  const rolls = new LoadedDice([d20(10 - power), ...Array(count).fill([3, 8])]);
  const e = arena([[c, 3, 4], [m, 4, 4], [wolf, 5, 4]], rolls);
  const sword = m.attacks[0]!, original = sword.dice;
  wolf.ac = sword.bonus + 10;
  const choices = forms(e, c);
  expect(choices).toHaveLength(1);
  expect(choices[0]).toMatchObject({ id: main, name: 'Runic Weapon', cost: 2, blocked: null });
  expect(choices[0]!.desc).toBe(spellText(SPELLS['runic-weapon']!, level));
  expect(choices[0]!.desc).toContain('+' + power + ' item');
  expect(choices[0]!.effect!(m)).toContain(count + 'd8+4');
  act(e, c, main, target(m));
  expect(c.turn.actions).toBe(1);
  expect(c.caster!.spent).toEqual(['runic-weapon']);
  const hit = 4 + count * 4.5;
  const strike = attack(e, m, 'main:longsword');
  expect(strike.name).toBe('Longsword +' + power);
  expect(strike.desc).toContain(count + 'd8+4');
  expect(strike.preview!(wolf)).toMatchObject({
    bonus: sword.bonus + power, notes: ['+' + power + ' runic weapon'], damage: [hit, hit * 2],
  });
  const result = drive(e.strike(m, sword, wolf)).result;
  expect(result.degree).toBe(2);
  expect(result.dealt).toBe(4 + 3 * count);
  expect(rolls.left).toBe(0);
  expect(sword.dice).toBe(original);
});

test('Vicious Swing adds its own die after the minimum and doubles the lot on a critical hit', () => {
  const c = caster(), m = hero('maren'), f = foe('wolf');
  m.feats.add('vicious-swing');
  const e = arena([[c, 3, 3], [m, 4, 3], [f, 5, 3]], new LoadedDice([d20(20), [1, 8], [2, 8], [3, 8]]));
  act(e, c, main, target(m));
  const action = actionsFor(e, m).find(a => a.id === 'vicious-swing')!;
  expect(action.preview!(f).damage).toEqual([17.5, 35]);
  expect(act(e, m, action.id, target(f)).events).toContainEqual(expect.objectContaining({ detail: '20 slashing' }));
});

test.each([main, off])('%s affects only the chosen hand, including a throw with the same dagger', id => {
  const c = caster(), p = hero('pip'), f = foe('wolf');
  const e = arena([[c, 3, 3], [p, 4, 3], [f, 5, 3]]);
  p.acted = f.acted = true;
  expect(forms(e, c).map(a => [a.variant, a.runicHand])).toEqual([['Main hand', 'main'], ['Off hand', 'off']]);
  const before = p.attacks.map(a => strikePreview(e, p, a, f));
  act(e, c, id, target(p));
  for (const [i, weapon] of p.attacks.entries()) {
    const applies = weapon.hand === (id === main ? 'main' : 'off');
    const next = strikePreview(e, p, weapon, f);
    expect(next.bonus - before[i]!.bonus).toBe(applies ? 1 : 0);
    expect(next.damage![0] - before[i]!.damage![0]).toBe(applies ? id === main ? 3.5 : 2.5 : 0);
  }
  expect(quickStrikes(actionsFor(e, p))[0]!.id).toBe(id === main ? 'strike:main:shortsword' : 'strike:off:dagger');
});

test('a second casting on the other hand survives a swap to an identical spare', () => {
  const c = caster(5), p = toCreature({ ...build('pip'), hands: { main: 'dagger', off: 'dagger' }, altHands: { main: 'dagger' } });
  const e = arena([[c, 3, 3], [p, 4, 3], [foe('wolf'), 5, 3]]);
  c.caster!.spells.push('runic-weapon');
  act(e, c, off, target(p));
  expect(attack(e, p, 'off:dagger').name).toBe('Off-hand dagger +1');
  expect(attack(e, p, 'main:dagger').name).toBe('Main dagger');
  c.turn = freshTurn();
  act(e, c, main, target(p));
  expect(p.effects.filter(x => x.rune)).toHaveLength(2);
  act(e, p, 'swap');
  expect(attack(e, p, 'main:dagger').rune).toBeUndefined();
  act(e, p, 'swap');
  expect(attack(e, p, 'main:dagger').rune).toBe(1);
  expect(attack(e, p, 'off:dagger:thrown').rune).toBe(1);
});

test('recasting refreshes one rune without stacking or erasing the other hand', () => {
  const c = caster(), other = toCreature({ ...build('brannoch'), id: 'second' }), p = hero('pip'), f = foe('wolf');
  const e = arena([[c, 3, 3], [other, 4, 4], [p, 4, 3], [f, 5, 3]]);
  act(e, c, main, target(p));
  const sword = p.attacks[0]!;
  runeOn(p, sword)!.expires!.turns = 3;
  expect(forms(e, other)[0]!.effect!(p)).toContain('Refresh to 10 rounds');
  act(e, other, main, target(p));
  expect(p.effects.filter(x => x.rune)).toMatchObject([{ source: other.id, expires: { turns: 10, who: other.id } }]);
  expect(e.attackBonus(p, sword, f).total).toBe(sword.bonus + 1);
});

test('a stronger rune cannot be downgraded', () => {
  const high = caster(11), low = toCreature({ ...build('brannoch'), id: 'second' }), p = hero('pip');
  const e = arena([[high, 3, 3], [low, 4, 4], [p, 4, 3], [foe('wolf'), 5, 3]]);
  act(e, high, main, target(p));
  act(e, low, main, target(p));
  expect(low.turn.actions).toBe(3);
  expect(low.caster!.spent).toEqual([]);
  expect(runeOn(p, p.attacks[0]!)?.rune).toBe(2);
});

test('a shield, a fist, an enemy and an out-of-reach ally are invalid before spending a slot', () => {
  const c = caster(), p = hero('pip'), f = foe('wolf'), m = hero('maren');
  const e = arena([[c, 3, 3], [p, 9, 3], [f, 3, 4], [m, 4, 3]]);
  const aim = forms(e, c)[1]!.aim;
  if (aim.kind !== 'creature') throw Error('Missing target choice');
  expect(aim.why(c)).toBe('No off-hand weapon');
  expect(aim.why(f)).toBe('Not a friend');
  expect(aim.why(p)).toBe('Out of range');
  act(e, c, off, target(m));
  act(e, c, 'swap');
  act(e, c, main, target(c));
  act(e, c, main, target(f));
  act(e, c, off, target(p));
  expect(c.turn.actions).toBe(2);
  expect(c.caster!.spent).toEqual([]);
  c.feats.add('reach-spell');
  c.turn = freshTurn();
  act(e, c, 'shape:reach');
  act(e, c, off, target(p));
  expect(c.turn.actions).toBe(0);
  expect(attack(e, p, 'off:dagger').rune).toBe(1);
});

test('when everyone is unarmed there is one disabled spell', () => {
  const c = caster(), e = arena([[c, 3, 3], [foe('wolf'), 5, 3]]);
  act(e, c, 'swap');
  expect(forms(e, c)).toMatchObject([{ id: main, blocked: 'Nobody holds a weapon in that hand' }]);
});

test('a failed concealed check spends the slot but leaves the weapon unchanged', () => {
  const c = caster(), p = hero('pip'), f = foe('wolf');
  const e = arena([[c, 3, 3], [p, 4, 3], [f, 5, 3]], new LoadedDice([d20(4)]));
  drive(e.afflict(c, 'dazzled', 1, f));
  act(e, c, off, target(p));
  expect(c.caster!.spent).toEqual(['runic-weapon']);
  expect(p.effects.some(x => x.rune)).toBe(false);
});

test('a Zeal cleric can stack Weapon Surge with an item bonus on one weapon', () => {
  const c = toCreature({ ...build('brannoch'), subclass: 'cloistered', domain: 'zeal', armor: 'clothing', hands: { main: 'mace' } });
  const f = foe('wolf'), e = arena([[c, 3, 3], [f, 4, 3]], new LoadedDice([d20(7), [1, 6], [2, 6], [3, 6]]));
  const mace = c.attacks[0]!;
  act(e, c, main, target(c));
  act(e, c, 'cast:weapon-surge:0');
  expect(strikePreview(e, c, mace, f)).toMatchObject({ bonus: 8, damage: [13.5, 27] });
  expect(drive(e.strike(c, mace, f, { reaction: true })).result.dealt).toBe(9);
  expect(e.weaponSurge(c, mace)).toBe(false);
  expect(runeOn(c, mace)?.rune).toBe(1);
});

test('the rune expires on the tenth caster turn after the cast', () => {
  const c = caster(), p = hero('pip'), f = foe('wolf');
  c.pos = { x: 1, y: 2 }; p.pos = { x: 2, y: 2 }; f.pos = { x: 16, y: 12 }; f.speed = 0;
  const e = new Encounter(new Grid(20, 20), [c, p, f], new SeededRng(7), undefined, { goal: { kind: 'hold', rounds: 11 } });
  const turns: number[] = [];
  const { result } = drive(e.run(), ask => {
    if (ask.kind !== 'turn') return false;
    if (ask.id === c.id) {
      if (e.round === 1 && c.turn.actions === 3) return { action: main, target: target(p) };
      turns.push(runeOn(p, p.attacks[0]!)?.expires?.turns ?? 0);
    }
    return { action: 'end' };
  });
  expect(result).toBe('party');
  expect(turns).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
});

test('an ally can choose a useful weapon, without spending a second slot to refresh it', () => {
  const c = caster(), m = hero('maren'), f = foe('wolf');
  const e = arena([[c, 3, 3], [m, 4, 3], [f, 10, 3]]);
  c.caster!.spells.push('runic-weapon');
  const choice = decide(e, c);
  expect(choice).toEqual({ action: main, target: target(m) });
  act(e, c, main, target(m));
  c.turn = freshTurn();
  expect(decide(e, c).action).not.toContain('cast:runic-weapon');
});

test.each([true, false])('a saved fight retains its original pair of weapons and dice · modern %s', current => {
  const { runicWeapon, ...prior } = FIGHT_RULES;
  const t = new Timeline({
    ...prior, ...(current && { runicWeapon }), scene: 'metro', time: 'night', challenge: 'normal', seed: 4,
    party: [{ build: build('brannoch', 9), at: { x: 9, y: 6 } }, { build: build('pip', 9), at: { x: 8, y: 6 } }],
    foes: [{ id: 'wolf', against: 9, at: { x: 8, y: 5 } }, { id: 'goblin-warrior', against: 9, at: { x: 11, y: 6 } }],
  }, [{ action: current ? off : main, target: { creatures: ['pip'] } }, { action: 'end' }]);
  const copy = Timeline.resume(structuredClone(t.save()));
  for (const run of [t, copy]) {
    const f = run.e.get('foe-0'), p = run.e.get('pip');
    expect(run.e.attackBonus(p, p.attacks[0]!, f).total).toBe(current ? 15 : 16);
    for (const action of ['strike:off:dagger', 'strike:main:shortsword']) {
      run.answer({ action, target: target(f) });
      while ('event' in run.step) run.proceed();
    }
    expect(f.maxHp - f.hp).toBe(current ? 39 : 47);
  }
  expect(copy.save()).toEqual(t.save());
  expect(Timeline.resume(structuredClone(t.save())).save()).toEqual(t.save());
});
