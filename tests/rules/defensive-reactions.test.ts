import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { LESSONS } from '../../src/game/lessons';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function attackMaren(...rolls: [number, number][]) {
  const maren = hero('maren'), rat = foe('giant-rat'), dice = new LoadedDice(rolls);
  const e = arena([[rat, 5, 5], [maren, 5, 6]], dice);
  const strike = () => e.strike(rat, rat.attacks[0]!, maren);
  return { e, maren, rat, dice, strike };
}

test('Call on Ancient Blood stays available through cover and applies to later magical saves this turn', () => {
  const dwarf = hero('brannoch'), mage = foe('rift-adept');
  const e = arena([[mage, 3, 5], [dwarf, 7, 5]], new LoadedDice([d20(11), d20(12), d20(12), d20(12)]));
  dwarf.reaction = true;
  e.grid.at({ x: 6, y: 5 })!.cover = true;
  const cone = drive(e.save(dwarf, 'ref', 17, ['magical'], mage, mage.pos));
  expect(cone.asks).toEqual([]);
  expect(cone.result).toBe(2);
  expect(dwarf.reaction).toBe(true);
  const arc = actionsFor(e, mage).find(a => a.spell === 'electric-arc')!;
  expect(arc.preview!(dwarf).bonus).toBe(4);
  const first = drive(e.save(dwarf, 'ref', 17, ['magical'], mage));
  expect(first.asks).toMatchObject([{ name: 'Call on Ancient Blood', prompt: expect.stringContaining('Reflex +4 → +5 vs DC 17') }]);
  expect(first.result).toBe(2);
  expect(dwarf.reaction).toBe(false);
  expect(arc.preview!(dwarf)).toMatchObject({ bonus: 5, notes: ['+1 ancient blood'] });
  expect(e.saveMods(dwarf, 'ref', ['magical'], mage, mage.pos).total).toBe(2);
  const again = drive(e.save(dwarf, 'fort', dwarf.saves.fort + 13, ['magical'], mage));
  expect(again.asks).toEqual([]);
  expect(again.result).toBe(2);
  expect(drive(e.save(dwarf, 'fort', dwarf.saves.fort + 13, ['poison'], mage)).result).toBe(1);
});

test.each(['water', 'oil', 'grease'] as const)('Ancient Blood only helps against magical slicks · %s', kind => {
  const dwarf = hero('brannoch'), mage = foe('goblin-pyro');
  const e = arena([[dwarf, 3, 4], [mage, 8, 4]], new LoadedDice([d20(12)]));
  dwarf.reaction = true;
  const to = { x: 4, y: 4 };
  if (kind === 'grease') act(e, mage, 'cast:grease:0', { point: to });
  else e.slicken([to], 17, kind);
  expect(e.spills[0]?.kind).toBe(kind === 'water' ? 'water' : 'oil');
  const { asks } = drive(e.walk(dwarf, [dwarf.pos, to]));
  expect(asks.map(a => a.kind)).toEqual(kind === 'grease' ? ['reaction'] : []);
  expect(dwarf.reaction).toBe(kind !== 'grease');
  expect(dwarf.effects.some(x => x.id === 'prone')).toBe(kind !== 'grease');
});

test.each([false, true])('Ancient Blood resumes at the choice and ends with the caster’s turn · use %s', use => {
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 66, challenge: 'normal',
    party: [{ build: PREMADES[2]!, at: { x: 6, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 6 } }],
  }, [{ action: 'end' }]);
  const copy = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, copy]) {
    const dwarf = line.heroes[0]!;
    expect(line.step).toMatchObject({ ask: { name: 'Call on Ancient Blood' } });
    line.answer(use);
    expect(line.e.saveMods(dwarf, 'will', ['magical']).total).toBe(Number(use));
    expect(dwarf.reaction).toBe(!use);
    while ('event' in line.step) line.proceed();
    expect(line.step).toMatchObject({ ask: { kind: 'turn', id: dwarf.id } });
    expect(line.e.saveMods(dwarf, 'will', ['magical']).total).toBe(0);
    expect(dwarf.hp).toBe(use ? 16 : 12);
  }
  expect(copy.save()).toEqual(t.save());
});

test.each([false, true])('the old reaction prompt under cover keeps its place in saved answers · current %s', current => {
  const { ancientBlood, ...prior } = FIGHT_RULES;
  const t = new Timeline({
    ...prior, ...(current && { ancientBlood }), scene: 'metro', time: 'night', seed: 6, challenge: 'normal',
    party: [{ build: PREMADES[2]!, at: { x: 6, y: 8 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 8 } }],
  }, [{ action: 'end' }]);
  if (!current) {
    expect(t.step).toMatchObject({ ask: { name: 'Call on Ancient Blood' } });
    t.answer(true);
    while ('event' in t.step) t.proceed();
  }
  expect(t.step).toMatchObject({ ask: { kind: 'turn', id: 'brannoch' } });
  expect(t.heroes[0]!.hp).toBe(17);
  expect(Timeline.resume(structuredClone(t.save())).save()).toEqual(t.save());
});

test('Reactive Shield stops the hit with the original die, logs the new AC and stays raised', () => {
  const { e, maren, rat, dice, strike } = attackMaren(d20(12));
  const before = maren.hp;
  const { asks, events, result } = drive(strike());
  expect(asks).toMatchObject([{ name: 'Reactive Shield', prompt: expect.stringContaining('Raise AC from 18 to 20 to turn a hit into a miss') }]);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'd20 12 +7 = 19 vs 20 [AC +2 Reactive Shield]' }));
  expect(result.degree).toBe(1);
  expect(maren.hp).toBe(before);
  expect(maren.reaction).toBe(false);
  expect(maren.shield?.raised).toBe(true);
  expect(e.ac(maren, rat).total).toBe(20);
  expect(dice.left).toBe(0);
});

test('raising after a critical hit keeps the original off-guard penalty and does not grant Shield Block too', () => {
  const { e, maren, rat, strike } = attackMaren(d20(19), [3, 6]);
  e.apply(maren, { id: 'feinted', name: 'Feinted', source: rat.id, note: 'next' });
  const { asks, result, events } = drive(strike());
  expect(asks).toMatchObject([{ name: 'Reactive Shield', prompt: expect.stringContaining('from 16 to 18 to turn a critical hit into a hit') }]);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'd20 19 +7 = 26 vs 18 [AC −2 feint, +2 Reactive Shield]' }));
  expect(result).toMatchObject({ degree: 2, dealt: 4 });
  expect(e.ac(maren, rat, rat.attacks[0]).total).toBe(20);
});

test('the shield replaces a smaller circumstance bonus and retains a separate status bonus', () => {
  const { e, maren, strike } = attackMaren(d20(13));
  maren.feats.add('first-watch');
  e.round = 1;
  e.apply(maren, { id: 'anthem', name: 'Anthem', source: maren.id, mods: [{ type: 'status', stat: 'ac', value: 1, label: 'anthem' }] });
  const { asks, events } = drive(strike());
  expect(asks).toMatchObject([{ prompt: expect.stringContaining('from 20 to 21') }]);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'd20 13 +7 = 20 vs 21 [AC +2 Reactive Shield, +1 anthem]' }));
});

test('a shield that cannot change the outcome leaves the reaction available', () => {
  const { e, maren, strike } = attackMaren(d20(13), [3, 6]);
  maren.feats.add('first-watch');
  e.round = 1;
  const { asks, result } = drive(strike());
  expect(asks).toEqual([]);
  expect(result.degree).toBe(2);
  expect(maren.reaction).toBe(true);
  expect(maren.shield?.raised).toBe(false);
});

test.each([10, 0])('a shield at %i HP cannot be raised, grant AC or block damage', hp => {
  const { e, maren, rat, strike } = attackMaren(d20(11), [2, 6], d20(15), [2, 6]);
  maren.shield!.hp = hp;
  maren.turn.actions = 1;
  expect(LESSONS.shield!.when(e, maren)).toBe(false);
  expect(actionsFor(e, maren).find(a => a.id === 'raise-shield')!.blocked).toMatch(/Broken/);
  expect(drive(strike()).asks).toEqual([]);
  maren.shield!.raised = true;
  expect(e.ac(maren, rat).total).toBe(maren.ac);
  const { asks, result } = drive(strike());
  expect(asks).toEqual([]);
  expect(result.dealt).toBe(3);
  expect(maren.reaction).toBe(true);
});

test('declining Nimble Dodge saves the reaction for a possible Reactive Shield', () => {
  const { maren, strike } = attackMaren(d20(11));
  maren.feats.add('nimble-dodge');
  const { asks, result } = drive(strike(), ask => ask.kind === 'reaction' && ask.name === 'Reactive Shield');
  expect(asks).toMatchObject([{ name: 'Nimble Dodge' }, { name: 'Reactive Shield' }]);
  expect(result.degree).toBe(1);
  expect(maren.shield?.raised).toBe(true);
});

test('a raised steel shield leaves the reaction free to Block instead of wasting it on a dodge', () => {
  const { maren, strike } = attackMaren(d20(13), [5, 6]);
  maren.feats.add('nimble-dodge');
  maren.shield!.raised = true;
  const { asks, result } = drive(strike());
  expect(asks).toMatchObject([{ name: 'Shield Block' }]);
  expect(result.dealt).toBe(1);
});

test.each(['hidden', 'blinded'] as const)('Nimble Dodge needs sight of the attacker when %s', status => {
  const { e, maren, rat, strike } = attackMaren(d20(2));
  maren.feats.add('nimble-dodge');
  if (status === 'hidden') e.apply(rat, { id: 'hidden', name: 'Hidden', source: rat.id, note: maren.id });
  else drive(e.afflict(maren, 'blinded', 1, rat));
  expect(drive(strike()).asks).toEqual([]);
  expect(maren.reaction).toBe(true);
});

test.each([false, true])('Nimble Dodge replaces lesser cover but never adds to standard cover · obstacle %s', obstacle => {
  const archer = foe('archer-sentry'), pip = hero('pip'), friend = hero('ilyrene');
  pip.feats.add('nimble-dodge');
  const e = arena([[archer, 1, 5], [friend, 4, 5], [pip, 9, 5]], new LoadedDice([d20(9)]));
  e.grid.at({ x: 7, y: 5 })!.cover = obstacle;
  const bow = archer.attacks[1]!;
  const shot = e.strike(archer, bow, pip);
  const { asks, events, result } = drive(shot);
  expect(asks).toHaveLength(obstacle ? 0 : 1);
  if (!obstacle) expect(asks[0]).toMatchObject({ name: 'Nimble Dodge', prompt: expect.stringContaining('from 19 to 20') });
  expect(result.degree).toBe(1);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: expect.stringContaining('19 vs 20') }));
  expect(pip.reaction).toBe(obstacle);
  expect(e.ac(pip, archer, bow).total).toBe(obstacle ? 20 : 19);
});

test.each([true, false])('a spell attack offers Nimble Dodge before rolling and never triggers Reactive Shield · dodge %s', dodge => {
  const pyro = foe('goblin-pyro'), maren = hero('maren');
  maren.feats.add('nimble-dodge');
  const dice = new LoadedDice([[1, 6], [1, 6], d20(10)]);
  const e = arena([[pyro, 5, 5], [maren, 5, 6]], dice);
  maren.feats.delete('reactive-strike');
  const { asks, events } = act(e, pyro, 'cast:ignition:0', { creatures: [maren.id] }, () => {
    expect(dice.left).toBe(1);
    return dodge;
  });
  expect(asks).toMatchObject([{ name: 'Nimble Dodge', prompt: expect.stringContaining('Ignition') }]);
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: dodge ? 'd20 10 +9 = 19 vs 20 [AC +2 Nimble Dodge]' : 'd20 10 +9 = 19 vs 18' }));
  expect(maren.hp === maren.maxHp).toBe(dodge);
  expect(maren.reaction).toBe(!dodge);
});

test.each([true, false])('a physical spell attack allows personal Shield Block but not Guard Ally · block %s', block => {
  const caster = hero('ilyrene'), maren = hero('maren'), guard = hero('brannoch');
  caster.side = 'foe';
  const dice = new LoadedDice([[5, 6], [3, 6], d20(15)]);
  const e = arena([[caster, 3, 5], [maren, 5, 5], [guard, 5, 6]], dice);
  act(e, guard, 'guard-ally', { creatures: [maren.id] });
  act(e, maren, 'raise-shield');
  const { asks } = act(e, caster, 'cast:telekinetic-projectile:0', { creatures: [maren.id] }, () => block);
  expect(asks).toMatchObject([{ id: maren.id, name: 'Shield Block', prompt: expect.stringContaining('Steel Shield 20 → 17 HP') }]);
  expect(maren.hp).toBe(maren.maxHp - (block ? 3 : 8));
  expect(maren.shield!.hp).toBe(block ? 17 : 20);
  expect(guard.reaction).toBe(true);
});

test.each(['resisted', 'immune'] as const)('no Shield Block against fire alone after physical damage is %s', how => {
  const { e, maren, rat } = attackMaren();
  if (how === 'resisted') maren.resist.piercing = 4;
  else maren.immune.push('piercing');
  act(e, maren, 'raise-shield');
  const { asks, result } = drive(e.harm(maren, [{ amount: 4, type: 'piercing' }, { amount: 6, type: 'fire' }], rat, { strike: true }));
  expect(asks).toEqual([]);
  expect(result).toBe(6);
  expect(maren.reaction).toBe(true);
});

test.each([
  [4, 20, 'Steel Shield takes no damage.'],
  [14, 11, 'Steel Shield 20 → 11 HP.'],
  [15, 10, 'Steel Shield 20 → 10 HP (breaks).'],
  [25, 0, 'Steel Shield 20 → 0 HP (shatters).'],
] as const)('the block preview and resolution agree for %i damage', (amount, hp, warn) => {
  const { e, maren, rat } = attackMaren();
  act(e, maren, 'raise-shield');
  const hit = () => e.harm(maren, [{ amount, type: 'slashing' }], rat, { strike: true });
  const { asks, result } = drive(hit());
  expect(asks).toMatchObject([{ name: 'Shield Block', prompt: expect.stringContaining(warn) }]);
  expect(result).toBe(Math.max(0, amount - 5));
  expect(maren.shield).toMatchObject({ hp, raised: hp > 10 });
  expect(maren.reaction).toBe(false);
});

test.each([true, false])('a physical shield and the Shield spell never absorb the same damage · use physical %s', physical => {
  const priest = hero('brannoch'), rat = foe('giant-rat');
  const e = arena([[priest, 5, 6], [rat, 5, 5]]);
  act(e, priest, 'raise-shield');
  act(e, priest, 'cast:shield:0');
  const { asks, result } = drive(e.harm(priest, [{ amount: 7, type: 'bludgeoning' }], rat, { strike: true }),
    () => ({ action: physical ? 'block-held' : 'block-spell' }));
  expect(asks).toMatchObject([{ name: 'Shield Block', blocks: [{ action: 'block-held' }, { action: 'block-spell' }] }]);
  expect(priest.shield!.hp).toBe(physical ? 18 : 20);
  expect(priest.used.has('shield-spell')).toBe(!physical);
  expect(result).toBe(2);
});

test.each([true, false])('resuming and undoing preserve the original reaction history with a broken shield · modern %s', modern => {
  const t = new Timeline({
    ...(modern && FIGHT_RULES), scene: 'metro', time: 'night', seed: 9, challenge: 'easy',
    party: [{ build: PREMADES[0]!, at: { x: 9, y: 6 }, state: { shield: 10 } }],
    foes: [{ id: 'giant-rat', at: { x: 9, y: 5 } }],
  });
  t.replay(undefined, 0, true);
  expect(t.step).toMatchObject({ ask: modern ? { kind: 'turn' } : { name: 'Reactive Shield' } });
  if (!modern) t.answer(true);
  while ('event' in t.step) t.proceed();
  expect(t.heroes[0]!.hp < t.heroes[0]!.maxHp).toBe(modern);
  t.answer({ action: 'end' });
  const saved = structuredClone(t.save());
  const back = Timeline.resume(saved);
  expect(back.save()).toEqual(saved);
  back.replay(undefined, 0, true);
  expect(back.step).toMatchObject({ ask: modern ? { kind: 'turn' } : { name: 'Reactive Shield' } });
});
