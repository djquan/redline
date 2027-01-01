import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, odds, sortie, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { condition, fortune } from '../../src/rules/creature';
import { BOONS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { exposedTo, hideChecks, spottedAlong } from '../../src/rules/stealth';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const pip = PREMADES.find(x => x.id === 'pip')!;
const archer = { ...pip, hands: pip.altHands!, altHands: pip.hands };

function bench(...rolls: number[]) {
  const c = toCreature(archer), across = foe('cultist'), side = foe('cultist', 1);
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[c, 5, 5], [across, 9, 5], [side, 5, 9]], dice);
  e.grid.at({ x: 6, y: 5 })!.cover = true;
  const hide = () => act(e, c, 'hide');
  const action = () => actionsFor(e, c).find(x => x.id === 'hide')!;
  return { c, across, side, dice, e, hide, action };
}

test('one roll against each angle, enhanced by Take Cover and checked against live Perception', () => {
  const { c, e, across, side, dice, hide } = bench(5);
  expect(exposedTo(e, c)).toEqual([side]);
  expect(hideChecks(e, c)).toMatchObject([{ observer: across, bonus: 8, dc: 14, notes: '+2 cover' }]);
  act(e, c, 'take-cover');
  drive(e.afflict(c, 'clumsy', 2, side));
  drive(e.afflict(c, 'frightened', 1, side));
  drive(e.afflict(across, 'sickened', 1, c));
  drive(e.afflict(side, 'dazzled', 1, c));
  expect(hideChecks(e, c)).toMatchObject([
    { observer: across, bonus: 8, dc: 13, reason: 'greater cover', dcNotes: '−1 sickened' },
    { observer: side, bonus: 4, dc: 14, reason: 'dazzled' },
  ]);
  expect(dice.left).toBe(1);
  const { events } = hide();
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('13 (+4 greater cover, −2 clumsy) vs 13 (−1 sickened)') }));
  expect(dice.left).toBe(0);
  expect(c.turn.actions).toBe(1);
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(e.hiddenFrom(c, side)).toBe(false);
  expect(e.cover(across, c)).toBe(4);
  expect(e.flatDc(across, c)).toBe(11);
  expect(e.flatDc(side, c)).toBe(5);
});

test.each([[1, 9, false], [1, -1, true], [20, 37, true], [20, 38, false]])(
  'a natural %i shifts one degree against DC %i', (die, dc, success) => {
    const { across, c, e, hide } = bench(die);
    across.perception = dc - 10;
    hide();
    expect(e.hiddenFrom(c, across)).toBe(success);
    expect(c.turn.attacks).toBe(0);
  });

test.each(['normal', 'inspired', 'foretold', 'cancelled'])('every Hide roll agrees with the forecast and spends Guidance and fortune once · %s', luck => {
  const pairs = luck === 'inspired' || luck === 'foretold';
  let successes = 0, chance = 0;
  const faces = Array.from({ length: 20 }, (_, i) => i + 1);
  for (const a of faces) for (const b of pairs ? faces : [0]) {
    const { c, e, across, side, dice, hide } = bench(...(pairs ? [a, b] : [a]));
    drive(e.afflict(side, 'dazzled', 1, c));
    e.apply(c, { id: 'guidance', source: c.id, name: 'Guidance', mods: [{ stat: 'skill', value: 1, label: 'guidance', type: 'status' }] });
    if (luck === 'inspired' || luck === 'cancelled') act(e, c, 'hero-point');
    if (luck === 'foretold' || luck === 'cancelled') e.apply(c, { id: 'foretold', name: 'Foretold', source: side.id });
    const check = hideChecks(e, c)[0]!;
    expect(check.bonus).toBe(9);
    const [crit, hit] = odds(check.bonus, check.dc, fortune(c));
    chance = crit + hit;
    hide();
    successes += Number(e.hiddenFrom(c, across));
    expect(dice.left).toBe(0);
    expect(c.effects.every(f => f.id === 'hidden')).toBe(true);
  }
  expect(successes / (pairs ? 400 : 20)).toBeCloseTo(chance);
});

test('a body between two creatures, prone cover in the open and a solid wall offer no Stealth roll', () => {
  const c = hero('pip'), friend = hero('maren'), rival = foe('cultist');
  const e = arena([[c, 3, 3], [friend, 5, 3], [rival, 7, 3]], new LoadedDice([]));
  expect(e.cover(rival, c)).toBe(1);
  act(e, c, 'drop-prone');
  act(e, c, 'take-cover');
  expect(hideChecks(e, c)).toEqual([]);
  act(e, c, 'hide');
  expect(c.turn.actions).toBe(1);
  e.grid.at({ x: 4, y: 3 })!.sight = true;
  e.lighting.dim = true;
  expect(exposedTo(e, c)).toEqual([]);
  expect(hideChecks(e, c)).toEqual([]);
});

test('a dim square hides a rogue from normal vision, then a moving light reveals the rogue', () => {
  const { e, c, across, side, hide } = bench(15);
  across.vision = 'low-light';
  side.pos = { x: 5, y: 10 };
  e.apply(side, { id: 'light', name: 'Light', source: side.id });
  e.lighting.dim = true;
  expect(hideChecks(e, c).map(x => x.reason)).toEqual(['cover', 'dim light']);
  hide();
  expect(e.hiddenFrom(c, side)).toBe(true);
  expect(e.hiddenFrom(c, across)).toBe(true);
  const route = [side.pos, { x: 5, y: 9 }];
  expect(spottedAlong(e, side, route)).toEqual([c]);
  expect(e.isLit(c.pos)).toBe(false);
  expect(e.hiddenFrom(c, side)).toBe(true);
  drive(e.walk(side, route));
  expect(e.isLit(c.pos)).toBe(true);
  expect(e.hiddenFrom(c, side)).toBe(false);
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(e.flatDc(side, c)).toBe(0);
});

test('a foe with low-light vision needs another reason to lose sight of a creature in dim light', () => {
  const { e, c, side, hide } = bench(20);
  e.lighting.dim = true;
  side.vision = 'low-light';
  hide();
  expect(e.hiddenFrom(c, side)).toBe(false);
  expect(e.flatDc(side, c)).toBe(0);
});

test('Outwit improves Stealth against hunted prey and never stacks with cover', () => {
  const c = toCreature({ ...PREMADES.find(x => x.id === 'grukka')!, subclass: 'outwit' });
  const prey = foe('cultist'), other = foe('cultist', 1);
  const e = arena([[c, 3, 3], [prey, 7, 3], [other, 3, 7]]);
  e.lighting.dim = true;
  act(e, c, 'hunt-prey', { creatures: [prey.id] });
  expect(hideChecks(e, c).map(x => x.bonus)).toEqual([c.skills.stealth + 2, c.skills.stealth]);
  expect(hideChecks(e, c)[0]!.notes).toBe('+2 outwit');
  e.grid.at({ x: 4, y: 3 })!.cover = true;
  expect(hideChecks(e, c)[0]!.bonus).toBe(c.skills.stealth + 2);
  act(e, c, 'take-cover');
  expect(hideChecks(e, c)[0]).toMatchObject({ bonus: c.skills.stealth + 4, notes: '+4 greater cover' });
});

test('a clear view halfway through a walk ends hiding even if the observer returns', () => {
  const { c, e, across, hide, action } = bench(20);
  hide();
  expect(action().blocked).toContain('Already hidden');
  const route = [across.pos, { x: 8, y: 6 }, { x: 7, y: 7 }, { x: 8, y: 6 }, across.pos];
  expect(spottedAlong(e, across, route)).toEqual([c]);
  expect(e.hiddenFrom(c, across)).toBe(true);
  const { events } = drive(e.walk(across, route));
  expect(events.filter(x => x.t === 'log' && x.text.includes('spots'))).toHaveLength(1);
  expect(e.cover(across, c)).toBe(2);
  expect(condition(c, 'hidden')).toBe(0);
  expect(action().blocked).toBeNull();
});

test('a Step between two covered squares keeps hiding, stepping out into view ends it', () => {
  const { e, c, across, hide } = bench(20);
  e.grid.at({ x: 6, y: 6 })!.cover = true;
  hide();
  act(e, c, 'step', { point: { x: 5, y: 6 } });
  expect(e.cover(across, c)).toBe(2);
  expect(e.hiddenFrom(c, across)).toBe(true);
  act(e, c, 'step', { point: { x: 6, y: 7 } });
  expect(e.cover(across, c)).toBe(0);
  expect(e.hiddenFrom(c, across)).toBe(false);
});

test.each(['fold', 'swap', 'forced'])('%s reveals only the exposed angle', move => {
  const { c, e, across, side, hide } = bench(19);
  e.grid.at({ x: 5, y: 6 })!.cover = true;
  hide();
  const to = { x: 8, y: 8 };
  if (move === 'fold') drive(e.fold(across, to));
  if (move === 'swap') {
    const friend = hero('maren');
    friend.pos = to;
    e.creatures.push(friend);
    drive(e.swap(across, friend));
  }
  if (move === 'forced') drive(e.walk(across, [across.pos, { x: 8, y: 6 }, { x: 8, y: 7 }, to], { forced: true }));
  expect(e.hiddenFrom(c, across)).toBe(false);
  expect(e.hiddenFrom(c, side)).toBe(true);
  expect(c.effects.find(f => f.id === 'hidden')?.observers).toEqual([side.id]);
});

test('trying again against an observer who spotted you cannot undo an earlier success', () => {
  const { c, e, across, side, hide, dice } = bench(6, 1, 15);
  drive(e.afflict(side, 'dazzled', 1, c));
  hide();
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(hideChecks(e, c).map(x => x.observer.id)).toEqual([side.id]);
  hide();
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(e.hiddenFrom(c, side)).toBe(false);
  hide();
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(e.hiddenFrom(c, side)).toBe(true);
  expect(dice.left).toBe(0);
});

test('a hidden target can foil an attack without revealing their own position', () => {
  const { c, e, across, hide, dice } = bench(12, 10);
  hide();
  const thrown = across.attacks.find(a => a.range)!;
  expect(strikePreview(e, across, thrown, c).notes).toContain('Hidden · DC 11 flat check · 50% go wide');
  const { events } = drive(e.strike(across, thrown, c));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 10 vs 11' }));
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(c.hp).toBe(c.maxHp);
  expect(dice.left).toBe(0);
});

test('only the first Strike gets the hidden attacker bonus and Sneak Attack, even on a miss', () => {
  const { c, e, across, hide } = bench(20, 1);
  hide();
  const bow = c.attacks.find(a => a.range)!;
  const first = strikePreview(e, c, bow, across);
  const follow = strikePreview(e, c, bow, across, { followThrough: true, map: -5 });
  expect(first.dc).toBe(across.ac - 2);
  expect(first.damage![0]).toBe(follow.damage![0] + 3.5);
  expect(follow.dc).toBe(across.ac);
  act(e, c, 'strike:main:shortbow', { creatures: [across.id] });
  expect(e.hiddenFrom(c, across)).toBe(false);
  expect(strikePreview(e, c, bow, across)).toEqual(follow);
});

test('Sudden Charge and a Stride into a Strike both forecast revealing the attacker', () => {
  const c = hero('maren'), across = foe('cultist');
  const e = arena([[c, 3, 4], [across, 7, 4]], new LoadedDice([d20(20), d20(1)]));
  e.grid.at({ x: 4, y: 4 })!.cover = true;
  act(e, c, 'hide');
  const charge = actionsFor(e, c).find(a => a.id === 'sudden-charge')!;
  expect(charge.preview!(across).dc).toBe(across.ac);
  expect(sortie(e, c, across)!.preview.dc).toBe(across.ac);
  expect(e.hiddenFrom(c, across)).toBe(true);
  const { events } = act(e, c, charge.id, { creatures: [across.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('vs ' + across.ac) }));
  expect(e.hiddenFrom(c, across)).toBe(false);
});

test('closing to melee spots a foe behind a bench before the attack roll', () => {
  const c = hero('maren'), across = foe('cultist');
  const e = arena([[c, 3, 4], [across, 7, 4]], new LoadedDice([d20(20), d20(1)]));
  e.grid.at({ x: 6, y: 4 })!.cover = true;
  act(e, across, 'hide');
  const charge = actionsFor(e, c).find(a => a.id === 'sudden-charge')!;
  const preview = charge.preview!(across);
  expect(preview.notes.join(' ')).not.toContain('flat check');
  expect(sortie(e, c, across)!.preview.odds).toEqual(preview.odds);
  expect(e.flatDc(c, across)).toBe(11);
  const { events } = act(e, c, charge.id, { creatures: [across.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('vs ' + across.ac) }));
  expect(e.flatDc(c, across)).toBe(0);
});

test('a spell reveals the caster before the spell attack, including in its forecast', () => {
  const c = hero('ilyrene'), across = foe('cultist');
  const e = arena([[c, 3, 4], [across, 7, 4]], new LoadedDice([d20(20), [1, 6], [1, 6], d20(1)]));
  e.grid.at({ x: 4, y: 4 })!.cover = true;
  act(e, c, 'hide');
  expect(e.hiddenFrom(c, across)).toBe(true);
  const spell = actionsFor(e, c).find(a => a.spell === 'telekinetic-projectile')!;
  expect(spell.preview!(across).dc).toBe(across.ac);
  const { events } = act(e, c, spell.id, { creatures: [across.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('vs ' + across.ac) }));
  expect(e.hiddenFrom(c, across)).toBe(false);
});

test('Alley Cat lets its wearer Step into the open while hidden', () => {
  const { e, c, across, side } = bench();
  BOONS.alleycat!.grant(c);
  c.hp = Math.ceil(c.maxHp / 2);
  drive(e.harm(c, [{ type: 'force', amount: 1 }], across));
  act(e, c, 'step', { point: { x: 4, y: 6 } });
  expect(e.hiddenFrom(c, across)).toBe(true);
  expect(e.hiddenFrom(c, side)).toBe(true);
  act(e, c, 'stride', { point: { x: 4, y: 7 } });
  expect(condition(c, 'hidden')).toBe(0);
});

test('an archer can spend the last action hiding instead of firing with the full attack penalty', () => {
  const c = hero('maren'), rival = foe('archer-sentry');
  const e = arena([[rival, 4, 5], [c, 12, 5]]);
  e.grid.at({ x: 5, y: 5 })!.cover = true;
  rival.turn.actions = 1;
  rival.turn.attacks = 2;
  expect(decide(e, rival).action).toBe('strike:m1');
  act(e, c, 'raise-shield');
  expect(decide(e, rival)).toEqual({ action: 'hide' });
  e.grid.at({ x: 5, y: 5 })!.cover = false;
  expect(decide(e, rival).action).not.toBe('hide');
});

test.each([true, false])('a saved bench fight retains its original eligibility and cover bonus · modern %s', modern => {
  const { stealth, coverDuration, ...old } = FIGHT_RULES;
  const t = new Timeline({
    ...old, ...(modern && { stealth, coverDuration }), scene: 'metro', time: 'night', seed: 17, challenge: 'easy',
    party: [{ build: archer, at: { x: 7, y: 9 } }],
    foes: [{ id: 'cultist', at: { x: 7, y: 6 } }, { id: 'ruffian-foe', at: { x: 9, y: 9 } }],
  }, [{ action: 'take-cover' }, { action: 'hide' }]);
  const copy = Timeline.resume(structuredClone(t.save()));
  expect(copy.mark).toBe(t.mark);
  expect(copy.save()).toEqual(t.save());
  const { e } = copy, c = copy.heroes[0]!;
  expect(e.hiddenFrom(c, e.get('foe-0'))).toBe(modern);
  expect(e.hiddenFrom(c, e.get('foe-1'))).toBe(false);
  expect(e.cover(e.get('foe-0'), c)).toBe(modern ? 4 : 2);
  copy.replay(undefined, 0, true);
  expect(copy.canAnswer({ action: 'hide' })).toBe(modern);
});
