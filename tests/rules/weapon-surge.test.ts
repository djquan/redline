import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, quickStrikes, sortie, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Build, type Hands, problems, toCreature } from '../../src/rules/character';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { intercept } from '../../src/rules/watch';
import { act, arena, d20, drive, foe, LoadedDice } from './harness';

const main = 'cast:weapon-surge:0', off = 'cast:weapon-surge:1';
const build = (level = 1, hands: Hands = { main: 'mace', off: 'dagger' }): Build => ({
  ...PREMADES.find(b => b.id === 'brannoch')!, level, subclass: 'cloistered', domain: 'zeal', armor: 'clothing',
  hands, altHands: { main: 'spear' },
});
const d6 = (n: number): [number, number] => [n, 6];

for (const [level, dice, spirit] of [[1, 1, 1], [5, 2, 1], [8, 2, 1], [9, 3, 2], [10, 3, 2], [16, 3, 2], [17, 3, 3]] as const) {
  test.each([false, true])(`level ${level} · ${spirit} spirit dice in spellbook, preview and Strike · critical %s`, critical => {
    const c = toCreature(build(level)), f = foe('wolf'), mace = c.attacks[0]!;
    const rolls = new LoadedDice([d20(critical ? 19 : 9), ...Array(dice).fill(d6(1)), ...Array(spirit).fill(d6(4))]);
    const e = arena([[c, 5, 4], [f, 5, 5]], rolls);
    f.ac = mace.bonus + 10;
    const casts = actionsFor(e, c).filter(a => a.spell === 'weapon-surge');
    expect(casts.map(a => [a.id, a.variant, a.cost])).toEqual([[main, 'Mace', 1], [off, 'Dagger', 1]]);
    expect(spellText(SPELLS['weapon-surge']!, level)).toContain('+' + spirit + 'd6 spirit');
    expect(casts[0]!.desc).toContain('+' + spirit + 'd6 spirit');
    expect(SPELLS['weapon-surge']!.traits).toContain('sanctified');
    const before = strikePreview(e, c, mace, f);
    act(e, c, main);
    expect(c.turn).toMatchObject({ actions: 2, attacks: 0 });
    expect(c.caster!.focus).toBe(0);
    expect(actionsFor(e, c).find(a => a.id === off)?.blocked).toBe('No Focus Points');
    const forecast = strikePreview(e, c, mace, f);
    expect(forecast.bonus).toBe(before.bonus + 1);
    expect(forecast.damage).toEqual([before.damage![0] + spirit * 3.5, before.damage![1] + spirit * 7]);
    expect(forecast.also).toBe('Weapon Surge · +' + spirit + 'd6 spirit');
    const { events, result } = drive(e.strike(c, mace, f));
    const scale = critical ? 2 : 1;
    expect(result.degree).toBe(critical ? 3 : 2);
    expect(result.parts).toEqual([{ type: 'bludgeoning', amount: (dice + 3) * scale }, { type: 'spirit', amount: 4 * spirit * scale }]);
    expect(events.find(x => x.t === 'swing')?.attack.traits).toContain('sanctified');
    expect(mace.traits).not.toContain('sanctified');
    expect(e.weaponSurge(c, mace)).toBe(false);
    expect(rolls.left).toBe(0);
  });
}

test.each(['strike:main:mace', 'strike:body:fist', 'item:acid-flask'])('%s leaves the dagger charged for a thrown Strike', other => {
  const c = toCreature({ ...build(), items: { 'acid-flask': 1 } }), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([d20(1), d20(1)]));
  act(e, c, off);
  const list = actionsFor(e, c);
  expect(list.find(a => a.id === other)!.preview!(f).notes).not.toContain('+1 weapon surge');
  expect(quickStrikes(list).map(a => a.id).slice(0, 2)).toEqual(['strike:off:dagger', 'strike:off:dagger:thrown']);
  act(e, c, other, { creatures: [f.id] });
  expect(c.turn.attacks).toBe(1);
  const charged = () => actionsFor(e, c).filter(a => a.attack && a.surge);
  expect(charged().map(a => a.id)).toEqual(['strike:off:dagger', 'strike:off:dagger:thrown']);
  expect(charged()[1]!.preview!(f).notes).toEqual(['−4 multiple attacks', '+1 weapon surge']);
  const { events } = act(e, c, 'strike:off:dagger:thrown', { creatures: [f.id] });
  expect(events.find(x => x.t === 'swing')).toMatchObject({ degree: 0, attack: { traits: expect.arrayContaining(['sanctified']) } });
  expect(charged()).toEqual([]);
});

test('two identical weapons keep separate charges and the approach uses the chosen hand', () => {
  const c = toCreature(build(1, { main: 'dagger', off: 'dagger' })), f = foe('wolf');
  const e = arena([[c, 3, 3], [f, 6, 3]]);
  expect(actionsFor(e, c).filter(a => a.spell === 'weapon-surge').map(a => a.variant)).toEqual(['Main dagger', 'Off-hand dagger']);
  act(e, c, off);
  expect(c.attacks.filter(a => e.weaponSurge(c, a)).map(a => a.id)).toEqual(['off:dagger', 'off:dagger:thrown']);
  const walk = sortie(e, c, f)!;
  expect(walk.strike.id).toBe('strike:off:dagger');
  expect(walk.preview.notes).toContain('+1 weapon surge');
});

test('a second set with the same weapon ID cannot take the charge, even when drawn in the same hand', () => {
  const c = toCreature({ ...build(), altHands: { main: 'mace' } }), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([]));
  act(e, c, main);
  act(e, c, 'swap');
  expect(e.weaponSurge(c, c.attacks[0]!)).toBe(false);
  act(e, c, 'swap');
  expect(e.weaponSurge(c, c.attacks[0]!)).toBe(true);
});

test('unarmed or holding a shield alone cannot spend focus, drawing a spear offers one choice', () => {
  const c = toCreature(build(1, { main: 'fist', off: 'steel-shield' })), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]]);
  const casts = () => actionsFor(e, c).filter(a => a.spell === 'weapon-surge');
  expect(casts()).toMatchObject([{ blocked: 'Wield a weapon first' }]);
  act(e, c, main);
  expect(c.caster!.focus).toBe(1);
  expect(c.turn.actions).toBe(3);
  act(e, c, 'swap');
  expect(casts()).toMatchObject([{ id: main, blocked: null, desc: expect.stringContaining('Spear') }]);
});

test('a grabbed caster loses the Focus Point on a failed manipulate check without charging a weapon', () => {
  const c = toCreature(build()), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([d20(4)]));
  drive(e.afflict(c, 'grabbed', 1, f));
  expect(actionsFor(e, c).find(a => a.id === off)?.grabCheck).toBe(true);
  act(e, c, off);
  expect(c.caster!.focus).toBe(0);
  expect(c.effects.some(x => x.id === 'weapon-surge')).toBe(false);
});

test('failure to see the foe spends the charge on that Strike, without a damage roll', () => {
  const c = toCreature(build()), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([d20(1)]));
  act(e, c, main);
  drive(e.afflict(c, 'dazzled', 1, f));
  const { events } = drive(e.strike(c, c.attacks[0]!, f));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 1 vs 5' }));
  expect(e.weaponSurge(c, c.attacks[0]!)).toBe(false);
});

test('a paired attack reserves the off-hand bonus for its second roll', () => {
  const c = toCreature(build()), f = foe('wolf');
  c.feats.add('double-slice');
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([d20(8), d20(8), [3, 4], d6(5)]));
  act(e, c, off);
  const pair = actionsFor(e, c).find(a => a.id === 'double-slice')!;
  const preview = pair.preview!(f);
  expect(preview.bonus).toBe(6);
  expect(preview.also).toBe('Then Dagger at 65%');
  const { events } = act(e, c, pair.id, { creatures: [f.id] });
  const swings = events.filter(x => x.t === 'swing');
  expect(swings.map(x => [x.attack.hand, x.degree, x.attack.traits.includes('sanctified')])).toEqual([
    ['main', 1, false], ['off', 2, true],
  ]);
  expect(f.maxHp - f.hp).toBe(11);
});

test('spirit resistance applies after critical doubling and does not reduce a weapon hit', () => {
  const c = toCreature(build()), f = foe('wolf'), mace = c.attacks[0]!;
  const e = arena([[c, 5, 4], [f, 5, 5]], new LoadedDice([d20(20), d6(4), d6(4)]));
  f.resist.spirit = 5;
  act(e, c, main);
  expect(strikePreview(e, c, mace, f).damage).toEqual([6.5, 15]);
  expect(drive(e.strike(c, mace, f)).result.dealt).toBe(17);
});

test('Keep Watch can discharge the main weapon before the next turn', () => {
  const c = toCreature(build()), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 6]], new LoadedDice([d20(8), d6(1), d6(5)]));
  act(e, c, 'watch', { creatures: [c.id] });
  act(e, c, main);
  const from = f.pos;
  f.pos = { x: 5, y: 5 };
  const { asks, events } = drive(intercept(e, c, f, from));
  expect(asks).toMatchObject([{ name: 'Keep Watch', prompt: expect.stringContaining('Weapon Surge · +1d6 spirit') }]);
  expect(events).toContainEqual(expect.objectContaining({ detail: '4 bludgeoning + 5 spirit' }));
  expect(c.reaction).toBe(false);
  expect(e.weaponSurge(c, c.attacks[0]!)).toBe(false);
});

test('an ally charges the Strike it can make, with enough time and no threatened cast', () => {
  const c = toCreature(build(9)), f = foe('wolf');
  const e = arena([[c, 5, 4], [f, 5, 5]]);
  c.turn.actions = 1;
  expect(decide(e, c).action).not.toContain('weapon-surge');
  expect(actionsFor(e, c).find(a => a.id === main)?.desc).toContain('No actions left to Strike');
  c.turn.actions = 2;
  f.feats.add('reactive-strike');
  expect(decide(e, c).action).not.toContain('weapon-surge');
  f.feats.delete('reactive-strike');
  f.hp = f.maxHp = 80;
  expect(decide(e, c).action).toBe(main);
  act(e, c, main);
  expect(decide(e, c)).toEqual({ action: 'strike:main:mace', target: { creatures: [f.id] } });
});

function duel(current: boolean) {
  const { weaponSurge, ...prior } = FIGHT_RULES;
  const priest = build(9);
  expect(problems(priest)).toEqual([]);
  return new Timeline({
    ...prior, ...(current && { weaponSurge }), scene: 'metro', time: 'night', challenge: 'normal', seed: 1,
    party: [{ build: priest, at: { x: 9, y: 6 } }], foes: [{ id: 'wolf', against: 9, at: { x: 9, y: 5 } }],
  }, [{ action: main }]);
}

test.each([true, false])('a reload preserves the selected weapon and the original dice order · modern %s', current => {
  const t = duel(current);
  const copy = Timeline.resume(structuredClone(t.save()));
  for (const run of [t, copy]) {
    const c = run.heroes[0]!, f = run.e.get('foe-0');
    const dagger = c.attacks.find(a => a.id === 'off:dagger')!;
    expect(run.e.weaponSurge(c, dagger)).toBe(!current);
    expect(strikePreview(run.e, c, c.attacks[0]!, f).damage).toEqual(current ? [20.5, 41] : [17, 34]);
    for (const action of ['strike:body:fist', 'strike:main:mace']) {
      run.answer({ action, target: { creatures: [f.id] } });
      while ('event' in run.step) run.proceed();
    }
    expect(f.maxHp - f.hp).toBe(current ? 36 : 13);
  }
  expect(copy.save()).toEqual(t.save());
  expect(Timeline.resume(structuredClone(t.save())).save()).toEqual(t.save());
});

test('an unused surge expires at the start of the next turn', () => {
  const t = duel(true);
  t.answer({ action: 'end' });
  while ('event' in t.step) t.proceed();
  const c = t.heroes[0]!;
  expect(t.e.round).toBe(2);
  expect(c.effects.some(x => x.id === 'weapon-surge')).toBe(false);
});
