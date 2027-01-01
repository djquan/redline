import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Build, toCreature } from '../../src/rules/character';
import { type Creature, freshTurn } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { talentsFor } from '../../src/rules/talents';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const grukka = PREMADES.find(b => b.id === 'grukka')!;
const hunter: Build = {
  ...grukka, ancestry: 'human', heritage: 'versatile-human', ancestryFeat: 'natural-ambition', generalFeats: ['toughness'],
  classFeats: ['twin-takedown', 'hunted-shot'], keyAbility: 'dex', hands: { main: 'shortbow' },
  altHands: grukka.hands, level: 2, learned: ['hunters-aim'],
};
const target = (x: Creature) => ({ creatures: [x.id] });
const aim = 'hunters-aim';

function lane(dice: LoadedDice, hands = hunter.hands) {
  const c = toCreature({ ...hunter, hands }), ally = hero('maren'), wolf = foe('wolf');
  const e = arena([[c, 1, 2], [ally, 3, 2], [wolf, 5, 2]], dice);
  const action = (id = aim) => actionsFor(e, c).find(a => a.id === id)!;
  const preview = (id = aim) => action(id).preview!(wolf);
  const shoot = (id = aim) => act(e, c, id, target(wolf));
  return { c, e, ally, wolf, action, preview, shoot };
}

test('a ranger can learn Aim for a thrown weapon or spare bow without losing the default melee pick', () => {
  const offers = talentsFor(grukka);
  expect(offers[0]!.id).toBe('monster-hunter');
  expect(offers.find(t => t.id === aim)?.text).toContain('lesser cover');
  const melee = { ...grukka, hands: { main: 'longsword' } };
  expect(talentsFor(melee).some(t => t.id === aim)).toBe(true);
  expect(talentsFor({ ...melee, altHands: undefined }).some(t => t.id === aim)).toBe(false);
  expect(talentsFor({ ...grukka, hands: { main: 'crossbow' } })[0]!.id).toBe(aim);
});

test.each(['dim light', 'dazzled', 'whisper-elf'])('one aimed shot ignores %s and a creature in the way', source => {
  const dice = new LoadedDice([d20(5), [4, 6]]);
  const { e, c, wolf, shoot, action, preview } = lane(dice);
  if (source === 'whisper-elf') c.feats.add('whisper-elf');
  if (source === 'dim light') e.lighting.dim = true;
  else drive(e.afflict(c, 'dazzled', 1, wolf));
  shoot('hunt-prey');
  const plain = preview('strike:main:shortbow');
  expect(plain.dc).toBe(16);
  expect(plain.notes).toContain('AC +1 lesser cover');
  expect(plain.notes.join()).toContain('DC ' + (source === 'whisper-elf' ? 3 : 5) + ' flat check');
  expect(action()).toMatchObject({ cost: 2, provokes: true, blocked: null });
  expect(preview()).toMatchObject({ dc: 15, bonus: 10, odds: [0.3, 0.5, expect.closeTo(0.2)],
    notes: ['+2 hunter’s aim', 'Ignores concealment and lesser cover'] });
  expect(dice.left).toBe(2);
  const { events } = shoot();
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 5 +8 (+2 hunter’s aim) = 15 vs 15 · Ignores concealment and lesser cover' }));
  expect(c.turn).toMatchObject({ actions: 0, attacks: 1, flourish: false });
  expect(wolf.maxHp - wolf.hp).toBe(4);
  expect(dice.left).toBe(0);
  c.turn = freshTurn();
  expect(preview('strike:main:shortbow')).toEqual(plain);
});

test.each(['hidden', 'blinded'] as const)('Aim keeps the %s flat check even in dim light', condition => {
  const dice = new LoadedDice([d20(10)]);
  const { e, c, wolf, shoot, preview } = lane(dice);
  e.lighting.dim = true;
  shoot('hunt-prey');
  if (condition === 'hidden') e.apply(wolf, { id: 'hidden', name: 'Hidden', source: wolf.id, observers: [c.id] });
  else drive(e.afflict(c, 'blinded', 1, wolf));
  expect(preview().notes.join()).toContain('DC 11 flat check');
  expect(preview().notes).toContain('Ignores lesser cover');
  expect(preview().odds[2]).toBeCloseTo(0.6);
  expect(shoot().events).toContainEqual(expect.objectContaining({ detail: 'flat check 10 vs 11' }));
  expect(wolf.hp).toBe(wolf.maxHp);
  expect(c.turn.attacks).toBe(1);
  expect(dice.left).toBe(0);
});

test.each([2, 4])('terrain still gives +%i AC against Hunter’s Aim', cover => {
  const { e, wolf, shoot, preview } = lane(new LoadedDice([d20(4 + cover)]));
  e.grid.at({ x: 4, y: 2 })!.cover = true;
  if (cover === 4) act(e, wolf, 'take-cover');
  shoot('hunt-prey');
  expect(preview().dc).toBe(wolf.ac + cover);
  expect(preview().notes.join()).not.toContain('Ignores');
  expect(shoot().events.find(x => x.t === 'swing')?.degree).toBe(1);
});

test('the target keeps a raised shield and the archer still takes volley', () => {
  const { c, e, ally, wolf, shoot, preview } = lane(new LoadedDice([d20(8)]), { main: 'longbow' });
  wolf.shield = ally.shield;
  act(e, wolf, 'raise-shield');
  shoot('hunt-prey');
  expect(preview()).toMatchObject({ bonus: 8, dc: 17,
    notes: ['−2 volley', '+2 hunter’s aim', 'AC +2 shield', 'Ignores lesser cover'] });
  expect(shoot().events.find(x => x.t === 'swing')?.degree).toBe(1);
  expect(c.turn.attacks).toBe(1);
});

test('only your own current prey qualifies and a wall still stops the shot', () => {
  const dice = new LoadedDice([]), { c, ally, wolf, e, action, shoot } = lane(dice);
  ally.feats.add('hunt-prey');
  act(e, ally, 'hunt-prey', target(wolf));
  shoot();
  expect(c.turn.actions).toBe(3);
  shoot('hunt-prey');
  const other = foe('wolf', 1);
  other.pos = { x: 5, y: 5 };
  e.creatures.push(other);
  act(e, c, aim, target(other));
  e.grid.at({ x: 4, y: 2 })!.sight = true;
  const a = action();
  expect(a.blocked).toBe('No line of sight');
  expect(a.aim.kind === 'creature' && a.aim.why(wolf)).toBe('No line of sight');
  shoot();
  expect(c.turn).toMatchObject({ actions: 2, attacks: 0 });
});

test('crossbow Aim needs a loaded weapon and empties it even on a miss', () => {
  const { c, shoot, action } = lane(new LoadedDice([d20(1)]), { main: 'crossbow' });
  shoot('hunt-prey');
  shoot();
  c.turn = freshTurn();
  expect(action().blocked).toBe('Not loaded');
  shoot();
  expect(c.turn.actions).toBe(3);
  shoot('reload:main:crossbow');
  expect(action().blocked).toBeNull();
  expect(c.turn.actions).toBe(2);
});

test.each([[20, 10], [25, 6], [60, 0]])('hatchet at %i feet uses the prey increment and the right hand', (feet, bonus) => {
  const { c, wolf, action, shoot, preview } = lane(new LoadedDice([d20(1)]), { main: 'dagger', off: 'hatchet' });
  wolf.pos.x = c.pos.x + feet / 5;
  shoot('hunt-prey');
  expect(action().name).toBe('Aim · Dagger');
  expect(action('hunters-aim:off').name).toBe('Aim · Hatchet');
  expect(preview('hunters-aim:off').bonus).toBe(bonus);
  expect(shoot('hunters-aim:off').events.find(x => x.t === 'swing')?.attack.id).toBe('off:hatchet:thrown');
});

test('an aimed throw after a punch takes the agile Flurry penalty', () => {
  const { e, c, wolf, shoot, preview } = lane(new LoadedDice([d20(1), d20(1)]), grukka.hands);
  shoot('hunt-prey');
  c.turn = freshTurn();
  wolf.pos.x = 2;
  shoot('strike:body:fist');
  wolf.pos.x = 5;
  expect(preview().bonus).toBe(8);
  expect(preview().notes).toContain('−2 multiple attacks');
  expect(shoot().events.find(x => x.t === 'swing')?.degree).toBe(0);
  expect(c.turn.attacks).toBe(2);
  expect(e.cover(c, wolf)).toBe(1);
});

test('the +2 replaces a smaller Monster Hunter bonus on the first roll and uses it up', () => {
  const { c, shoot, preview } = lane(new LoadedDice([d20(20), d20(1)]));
  c.feats.add('monster-hunter');
  shoot('hunt-prey');
  expect(c.effects.some(x => x.id === 'monster-hunter')).toBe(true);
  expect(preview().bonus).toBe(10);
  expect(preview().notes.join()).not.toContain('monster hunter');
  shoot();
  expect(c.effects.some(x => x.id === 'monster-hunter')).toBe(false);
});

test('aiming a flask spends exactly one on release and preserves friendly splash', () => {
  const { c, e, wolf, ally, shoot, preview, action } = lane(new LoadedDice([d20(10)]));
  const id = 'hunters-aim:acid-flask';
  c.items['acid-flask'] = 1;
  ally.pos.x = 4;
  e.lighting.dim = true;
  shoot(id);
  expect(c.items['acid-flask']).toBe(1);
  shoot('hunt-prey');
  expect(preview(id).notes).toContain('Ignores concealment and lesser cover');
  expect(preview(id).also).toContain('Persistent acid');
  expect(action(id).group).toBe('item');
  shoot(id);
  expect(wolf.persistent.acid).toBe('1d6');
  expect(ally.maxHp - ally.hp).toBe(1);
  expect(c.items['acid-flask']).toBe(0);
  expect(action(id)).toBeUndefined();
  expect(c.turn.actions).toBe(0);
});

test('an enchanted off-hand hatchet stays distinct when aiming and throwing', () => {
  const c = toCreature({ ...hunter, hands: grukka.hands }), caster = hero('brannoch'), wolf = foe('wolf');
  const e = arena([[c, 2, 2], [caster, 2, 3], [wolf, 6, 2]], new LoadedDice([d20(4), [2, 6], [4, 6]]));
  act(e, caster, 'cast:runic-weapon:1', target(c));
  act(e, c, 'hunt-prey', target(wolf));
  const shots = actionsFor(e, c).filter(a => a.huntersAim);
  expect(shots.map(a => a.name)).toEqual(['Aim · Main hatchet', 'Aim · Off-hand hatchet +1']);
  expect(shots.map(a => a.preview!(wolf).bonus)).toEqual([10, 11]);
  act(e, c, shots[1]!.id, target(wolf));
  expect(wolf.maxHp - wolf.hp).toBe(9);
});

test('a Reactive Strike can drop the ranger before an aimed shot', () => {
  const c = toCreature(hunter), guard = foe('orc-veteran'), wolf = foe('wolf', 1);
  const e = arena([[c, 2, 2], [guard, 2, 3], [wolf, 6, 2]], new LoadedDice([d20(20), [5, 8]]));
  c.hp = 1;
  act(e, c, 'hunt-prey', target(wolf));
  const { events } = act(e, c, aim, target(wolf), () => false);
  expect(guard.reaction).toBe(false);
  expect(c.hp).toBe(0);
  expect(wolf.hp).toBe(wolf.maxHp);
  expect(events.some(x => x.t === 'swing' && x.id === c.id)).toBe(false);
});

test('a hidden target still needs a DC 9 check for a Whisper Elf and a failed check costs the flask', () => {
  const { e, c, wolf, shoot, preview } = lane(new LoadedDice([d20(8)]));
  c.items['alchemists-fire'] = 1;
  c.feats.add('whisper-elf');
  e.lighting.dim = true;
  shoot('hunt-prey');
  e.apply(wolf, { id: 'hidden', name: 'hidden', source: wolf.id, observers: [c.id] });
  const id = 'hunters-aim:alchemists-fire';
  expect(preview(id).notes.join()).toContain('DC 9 flat check');
  const { events } = shoot(id);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 8 vs 9' }));
  expect(events.some(x => x.t === 'splash')).toBe(false);
  expect(c.items['alchemists-fire']).toBe(0);
  expect(c.turn).toMatchObject({ actions: 0, attacks: 1 });
});

test('the ranger takes time to aim at a high AC foe behind an ally in dim light', () => {
  const { e, c, wolf, shoot } = lane(new LoadedDice([]));
  e.lighting.dim = true;
  wolf.ac = 25;
  wolf.pos.x = 8;
  c.feats.delete('hunted-shot');
  shoot('hunt-prey');
  expect(decide(e, c)).toEqual({ action: aim, target: target(wolf) });
});

test.each([true, false])('a suspended hunt uses the original cover and sight rules · modern %s', modern => {
  const { huntersAim, ...older } = FIGHT_RULES;
  const line = new Timeline({
    ...older, ...(modern && { huntersAim }), scene: 'metro', time: 'night', twist: 'dark', seed: 1, challenge: 'normal',
    party: [{ build: hunter, at: { x: 9, y: 6 } }, { build: { ...PREMADES[0]!, level: 2 }, at: { x: 9, y: 5 } }],
    foes: [{ id: 'wolf', against: 2, at: { x: 9, y: 4 } }, { id: 'goblin-warrior', against: 2, at: { x: 11, y: 6 } }],
  }, [{ action: 'hunt-prey', target: { creatures: ['foe-0'] } }]);
  expect(playable(line.save())).toBe(true);
  const back = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, back]) {
    const c = t.e.get(hunter.id), wolf = t.e.get('foe-0');
    const preview = actionsFor(t.e, c).find(a => a.id === aim)!.preview!(wolf);
    expect(preview.dc).toBe(modern ? 16 : 17);
    expect(preview.odds[2]).toBeCloseTo(modern ? 0.25 : 0.44);
    t.answer({ action: aim, target: target(wolf) });
    while ('event' in t.step) t.proceed();
    expect(wolf.maxHp - wolf.hp).toBe(modern ? 3 : 6);
  }
  expect(back.save()).toEqual(line.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
