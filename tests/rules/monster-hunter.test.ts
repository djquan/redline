import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import type { Creature } from '../../src/rules/creature';
import type { Encounter } from '../../src/rules/encounter';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const hunter = { ...PREMADES.find(b => b.id === 'grukka')!, classFeats: ['monster-hunter'], hands: { main: 'shortsword' } };
const hunt = (e: Encounter, c: Creature, target: Creature) => act(e, c, 'hunt-prey', { creatures: [target.id] });
const forecast = (e: Encounter, c: Creature, target: Creature) => actionsFor(e, c).find(a => a.id === 'hunt-prey')!.effect!(target);
const benefits = (e: Encounter, c: Creature, target: Creature) => strikePreview(e, c, c.attacks[0]!, target).notes.includes('+1 monster hunter');

test.each([
  ['giant-rat', 'Nature', 13], ['goblin-warrior', 'Society', 13], ['orc-veteran', 'Society', 15],
  ['imp', 'Religion', 15], ['wight', 'Religion', 18], ['sewer-ooze', 'Occultism', 15],
  ['receiver', 'Arcana', 18],
] as const)('Monster Hunter identifies %s with %s at DC %i', (id, skill, dc) => {
  const c = toCreature(hunter), target = foe(id);
  const e = arena([[c, 2, 3], [target, 5, 3]], new LoadedDice([d20(1)]));
  const text = forecast(e, c, target);
  expect(text).toContain('Always marks. ' + skill);
  expect(text).toContain('vs DC ' + dc);
  const { events } = hunt(e, c, target);
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringMatching('^' + skill + ' · .*vs ' + dc + '$') }));
  expect(target.effects.map(x => x.id)).toEqual(['prey']);
  expect(c.turn.actions).toBe(2);
});

test('Outwit helps on the very first identification, in the preview and on the roll', () => {
  const c = toCreature({ ...hunter, subclass: 'outwit' }), wolf = foe('wolf');
  const e = arena([[c, 3, 3], [wolf, 4, 3]], new LoadedDice([d20(19)]));
  expect(forecast(e, c, wolf)).toContain('Nature +6 (+2 outwit) vs DC 15 · 60% to learn weakest save · 10%');
  const { events } = hunt(e, c, wolf);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Nature · d20 19 +4 (+2 outwit) = 25 vs 15' }));
  expect(benefits(e, c, wolf)).toBe(true);
});

test('Flurry displays both attack penalties while the prey is alive', () => {
  const c = hero('grukka'), wolf = foe('wolf'), other = foe('wolf', 1);
  const e = arena([[c, 3, 3], [wolf, 4, 3], [other, 3, 4]], new LoadedDice([d20(1), d20(1)]));
  const strike = () => actionsFor(e, c).find(a => a.id === 'strike:main:hatchet')!;
  expect(strike().badge).toBe('');
  hunt(e, c, wolf);
  act(e, c, strike().id, { creatures: [other.id] });
  expect(strike().badge).toBe('−2 prey · −4');
  expect(strike().preview!(wolf).notes).toContain('−2 multiple attacks');
  expect(strike().preview!(other).notes).toContain('−4 multiple attacks');
  act(e, c, strike().id, { creatures: [wolf.id] });
  expect(strike().badge).toBe('−4 prey · −8');
  drive(e.harm(wolf, [{ type: 'force', amount: wolf.hp }], c));
  expect(strike().badge).toBe('−8');
});

test('the better construct skill and the grown level set the odds, including a status penalty', () => {
  const c = toCreature({ ...hunter, skills: ['crafting', 'religion', 'athletics', 'intimidation'] });
  const target = spawnGroup([{ id: 'receiver', against: 7 }])[0]!;
  const e = arena([[c, 2, 3], [target, 5, 3]], new LoadedDice([d20(20)]));
  drive(e.afflict(c, 'frightened', 1, target));
  expect(target.level).toBe(9);
  expect(forecast(e, c, target)).toContain('Crafting +2 (−1 frightened) vs DC 26 · 5% to learn weakest save · 0%');
  const { events } = hunt(e, c, target);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Crafting · d20 20 +3 (−1 frightened) = 22 vs 26' }));
  expect(target.effects.some(x => x.id === 'identified')).toBe(true);
  expect(benefits(e, c, target)).toBe(false);
});

test.each([1, 11, 20])('marking a different foe and returning never rerolls identification · first die %i', die => {
  const c = toCreature(hunter), a = foe('wolf'), b = foe('wolf', 1);
  const dice = new LoadedDice([d20(die), d20(20)]), e = arena([[c, 3, 4], [a, 4, 4], [b, 3, 5]], dice);
  expect(forecast(e, c, a)).toContain('Nature +4 vs DC 15 · 50% to learn weakest save · 5%');
  hunt(e, c, a);
  hunt(e, c, b);
  expect(forecast(e, c, a)).toContain('Already studied this foe');
  hunt(e, c, a);
  expect(dice.left).toBe(0);
  expect(a.effects.some(x => x.id === 'prey')).toBe(true);
  expect(a.effects.some(x => x.name === 'Weak Will')).toBe(die >= 11);
  expect(b.effects.some(x => x.id === 'prey')).toBe(false);
  expect([benefits(e, c, a), benefits(e, c, b)]).toEqual([die === 20, true]);
});

test('a critical identification is independent for each ally, each foe, and each actual attack roll', () => {
  const c = toCreature(hunter), ally = hero('maren'), wolf = foe('wolf'), other = foe('wolf', 1);
  const e = arena([[c, 3, 4], [ally, 4, 3], [wolf, 4, 4], [other, 3, 5]], new LoadedDice([d20(20), d20(1), d20(1), d20(1)]));
  hunt(e, c, wolf);
  expect(benefits(e, c, other)).toBe(false);
  const swing = (who: Creature, target: Creature, reaction = false) => drive(e.strike(who, who.attacks[0]!, target, { reaction }));
  swing(c, other);
  expect(benefits(e, c, wolf)).toBe(true);
  expect(benefits(e, ally, wolf)).toBe(true);
  expect(swing(ally, wolf, true).events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('+1 monster hunter') }));
  expect(benefits(e, ally, wolf)).toBe(false);
  expect(swing(c, wolf).events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('+1 monster hunter') }));
  expect(benefits(e, c, wolf)).toBe(false);
});

test('a failed flat check leaves the bonus for the first attack roll, even inside a pair', () => {
  const c = hero('grukka'), target = foe('wolf');
  c.feats.add('monster-hunter');
  const e = arena([[c, 4, 4], [target, 5, 4]], new LoadedDice([d20(20), d20(1), d20(10), d20(1)]));
  const second = () => actionsFor(e, c).find(a => a.id === 'twin-takedown')!.preview!(target).also;
  hunt(e, c, target);
  expect(second()).toBe('Then Hatchet at 55%');
  drive(e.afflict(c, 'dazzled', 1, target));
  const { events } = act(e, c, 'twin-takedown', { creatures: [target.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 1 vs 5' }));
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('−2 multiple attacks, +1 monster hunter') }));
  expect(benefits(e, c, target)).toBe(false);
});

test('a competing circumstance bonus wins and the attack still spends Monster Hunter', () => {
  const c = toCreature(hunter), target = foe('wolf');
  const e = arena([[c, 4, 4], [target, 5, 4]], new LoadedDice([d20(20), d20(1)]));
  hunt(e, c, target);
  const { events } = drive(e.strike(c, c.attacks[0]!, target, { bonus: [{ stat: 'attack', value: 2, type: 'circumstance', label: 'aim' }] }));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 1 +7 (+2 aim) = 10 vs 15' }));
  expect(benefits(e, c, target)).toBe(false);
});

test('declining Guidance on identification leaves it and a Hero Point intact, then the two attack bonuses stack', () => {
  const c = toCreature(hunter), priest = hero('brannoch'), target = foe('wolf');
  const e = arena([[c, 4, 4], [priest, 4, 3], [target, 5, 4]], new LoadedDice([d20(20), d20(1), d20(2)]));
  act(e, priest, 'cast:guidance:0', { creatures: [c.id] });
  act(e, c, 'hero-point');
  expect(forecast(e, c, target)).toContain('Nature +5 (+1 guidance) vs DC 15');
  const { events, asks } = act(e, c, 'hunt-prey', { creatures: [target.id] }, () => false);
  expect(asks).toMatchObject([{ name: 'Guidance', prompt: expect.stringContaining('Nature to identify Wolf') }]);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Nature · d20 20 +4 = 24 vs 15' }));
  const preview = strikePreview(e, c, c.attacks[0]!, target);
  expect(preview.notes).toEqual(expect.arrayContaining(['+1 guidance', '+1 monster hunter', 'rolls twice']));
  expect(preview.bonus).toBe(9);
  drive(e.strike(c, c.attacks[0]!, target));
  expect(c.effects.map(x => x.id)).toEqual([]);
});

test('a save, skill check and unarmed Escape cannot borrow or consume the attack bonus', () => {
  const c = toCreature(hunter), target = foe('wolf');
  const e = arena([[c, 4, 4], [target, 5, 4]], new LoadedDice([d20(20), d20(10), d20(10), d20(12)]));
  c.skills.athletics = c.skills.acrobatics = 0;
  hunt(e, c, target);
  drive(e.save(c, 'ref', 15, [], target));
  drive(e.skillCheck(c, 'nature', 15));
  drive(e.afflict(c, 'grabbed', 1, target));
  expect(actionsFor(e, c).find(a => a.id === 'escape')!.desc).toContain('Unarmed +7');
  const { events } = act(e, c, 'escape');
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('Unarmed · d20 12 +7 = 19') }));
  expect(benefits(e, c, target)).toBe(true);
});

test('a spell attack uses the same bonus in its forecast and roll, and the last opening clears on death', () => {
  const c = toCreature(hunter), mage = hero('ilyrene'), target = foe('wolf');
  const e = arena([[c, 4, 4], [mage, 3, 4], [target, 5, 4]], new LoadedDice([d20(20), [2, 4], [2, 4], d20(1)]));
  hunt(e, c, target);
  const fire = actionsFor(e, mage).find(a => a.spell === 'ignition')!;
  expect(fire.preview!(target).notes).toContain('+1 monster hunter');
  const { events } = act(e, mage, fire.id, { creatures: [target.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('+1 monster hunter') }));
  expect(fire.preview!(target).notes).not.toContain('+1 monster hunter');
  expect(benefits(e, c, target)).toBe(true);
  drive(e.harm(target, [{ type: 'force', amount: target.hp }], mage));
  expect(c.effects.some(x => x.id === 'monster-hunter')).toBe(false);
});

test.each([false, true])('saving after attacking the wrong foe preserves the original rule · current %s', current => {
  const { monsterHunter, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(current && { monsterHunter }), scene: 'metro', time: 'night', seed: 70, challenge: 'normal',
    party: [{ build: hunter, at: { x: 6, y: 6 } }, { build: PREMADES[2]!, at: { x: 6, y: 7 } }],
    foes: [{ id: 'wolf', at: { x: 7, y: 6 } }, { id: 'archer-sentry', at: { x: 6, y: 5 } }],
  }, [{ action: 'hunt-prey', target: { creatures: ['foe-0'] } }, { action: 'strike:main:shortsword', target: { creatures: ['foe-1'] } }]);
  const copy = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, copy]) {
    const c = t.heroes[0]!, wolf = t.e.get('foe-0');
    expect(benefits(t.e, c, wolf)).toBe(current);
    t.answer({ action: 'strike:main:shortsword', target: { creatures: [wolf.id] } });
    while ('event' in t.step) t.proceed();
    expect(benefits(t.e, c, wolf)).toBe(false);
    expect(wolf.hp).toBe(16);
  }
  expect(copy.save()).toEqual(line.save());
  copy.replay(undefined, 1, true);
  expect(benefits(copy.e, copy.heroes[0]!, copy.e.get('foe-1'))).toBe(!current);
});
