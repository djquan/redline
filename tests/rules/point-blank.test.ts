import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Build, toCreature } from '../../src/rules/character';
import { condition, freshTurn } from '../../src/rules/creature';
import { inPointBlank, pointBlankText, swapEndsStance } from '../../src/rules/point-blank';
import { idleFeats, PREMADES } from '../../src/rules/premades';
import { castSleep, wake } from '../../src/rules/sleep';
import { act, arena, autoplay, d20, drive, foe, LoadedDice } from './harness';

const enter = 'point-blank-stance', dismiss = 'dismiss-stance';
const fighter: Build = {
  ...PREMADES[0]!, ancestryBoosts: ['str', 'dex'], backgroundBoosts: ['str', 'dex'], keyAbility: 'dex',
  classFeats: [enter, 'sudden-charge'], hands: { main: 'shortbow' }, altHands: { main: 'longsword' }, armor: 'leather', items: {},
};

function lane(main = 'shortbow', ft = 10, dice?: LoadedDice, spare = 'longsword') {
  const c = toCreature({ ...fighter, hands: { main }, altHands: { main: spare } });
  const wolf = foe('wolf');
  const e = arena([[c, 1, 2], [wolf, 1 + ft / 5, 2]], dice, 32);
  const strike = 'strike:' + c.attacks.find(a => a.range)?.id;
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  const preview = (id = strike) => action(id).preview!(wolf);
  const shoot = (id = strike) => act(e, c, id, { creatures: [wolf.id] });
  return { c, wolf, e, strike, action, shoot, preview };
}

test.each([5, 30, 35, 100, 105])('longbow volley at %i feet only changes accuracy through 30 feet', ft => {
  const { e, c, action, preview, shoot } = lane('longbow', ft, new LoadedDice([d20(10), [4, 8]]));
  const before = preview();
  expect(before.bonus).toBe(ft <= 30 || ft > 100 ? 7 : 9);
  expect(action(enter)).toMatchObject({ blocked: null, cost: 1, provokes: false });
  act(e, c, enter);
  expect(c.turn).toMatchObject({ actions: 2, attacks: 0, flourish: false });
  const p = preview();
  expect(p.bonus).toBe(ft > 100 ? 7 : 9);
  expect(p.damage).toEqual(before.damage);
  expect(p.also).toBe(ft <= 30 ? 'Point Blank ignores volley' : undefined);
  const roll = shoot().events.find(ev => ev.t === 'log' && ev.detail?.startsWith('d20'));
  expect(roll).toMatchObject({ detail: expect.stringContaining('= ' + (10 + p.bonus) + ' vs 15') });
  expect(roll?.t === 'log' && roll.detail?.includes('Point Blank ignores volley')).toBe(ft <= 30);
});

test.each([
  ['shortbow', 60, 3.5, 12.5], ['crossbow', 120, 4.5, 9], ['hatchet', 10, 6.5, 13],
] as const)('%s gets damage through %i feet and no farther', (weapon, range, hit, crit) => {
  const { c, e, wolf, preview, action } = lane(weapon, range);
  const usual = preview();
  expect(action(enter).desc).toContain(`+2 circumstance damage within ${range} ft`);
  act(e, c, enter);
  expect(preview()).toMatchObject({ bonus: usual.bonus, damage: [hit + 2, crit + 4], also: 'Point Blank +2 damage' });
  wolf.pos.x++;
  expect(preview()).toMatchObject({ bonus: usual.bonus - 2, damage: [hit, crit] });
  expect(preview().also).toBeUndefined();
  expect(inPointBlank(c)).toBe(true);
});

test('Point Blank displaces a weaker circumstance bonus and doubles before deadly', () => {
  const { e, c, wolf, preview, shoot } = lane('shortbow', 10, new LoadedDice([d20(18), [4, 6], [5, 10]]));
  c.feats.add('mountain-strategy');
  wolf.traits = [...wolf.traits, 'goblin'];
  expect(preview().damage).toEqual([4.5, 14.5]);
  act(e, c, enter);
  expect(preview().damage).toEqual([5.5, 16.5]);
  expect(shoot().events).toContainEqual(expect.objectContaining({ detail: '12 piercing (Point Blank +4) + 5 deadly' }));
  expect(wolf.maxHp - wolf.hp).toBe(17);
  expect(preview().notes).toContain('−5 multiple attacks');
});

test('a higher circumstance bonus wins without a misleading Point Blank label', () => {
  const { e, c, preview, shoot } = lane('shortbow', 10, new LoadedDice([d20(10), [4, 6]]));
  e.apply(c, { id: 'moment', source: c.id, name: 'Moment', mods: [{ stat: 'damage', value: 3, type: 'circumstance', label: 'moment' }] });
  act(e, c, enter);
  expect(preview().damage).toEqual([6.5, 18.5]);
  expect(preview().also).toBeUndefined();
  expect(shoot().events).toContainEqual(expect.objectContaining({ detail: '7 piercing' }));
});

test('throwing a hatchet keeps the stance, swinging it never gains the damage bonus', () => {
  const { e, c, preview, shoot } = lane('hatchet', 5, new LoadedDice([d20(10), [4, 6]]));
  const melee = 'strike:main:hatchet';
  const before = preview(melee);
  act(e, c, enter);
  expect(preview(melee)).toEqual(before);
  expect(shoot().events).toContainEqual(expect.objectContaining({ detail: '9 slashing (Point Blank +2)' }));
  expect(inPointBlank(c)).toBe(true);
  expect(preview().also).toBe('Point Blank +2 damage');
  expect(preview(melee).also).toBeUndefined();
});

test('a flask gets the damage bonus only on a direct hit, never on splash or persistent acid', () => {
  const { e, c, wolf, preview, shoot } = lane('longbow', 20, new LoadedDice([d20(20)]));
  const id = 'item:acid-flask';
  c.items['acid-flask'] = 1;
  act(e, c, enter);
  expect(preview(id).damage).toEqual([4, 7]);
  expect(preview(id).also).toContain('Ordinary miss · 1 to target only');
  expect(preview(id).also).toContain('Point Blank +2 damage');
  shoot(id);
  expect(wolf.maxHp - wolf.hp).toBe(7);
  expect(wolf.persistent.acid).toBe('2d6');
});

test('a bow in reserve unlocks the feat but the fighter must draw it before entering', () => {
  const { e, c, action } = lane('longsword', 10, undefined, 'shortbow');
  const build = { ...fighter, hands: { main: 'longsword' } };
  expect(idleFeats(build).map(f => f.id)).toContain(enter);
  expect(idleFeats({ ...build, altHands: { main: 'hatchet' } }).map(f => f.id)).not.toContain(enter);
  expect(action(enter).blocked).toBe('Needs a ranged weapon');
  act(e, c, enter);
  expect(c.turn.actions).toBe(3);
  act(e, c, 'swap');
  act(e, c, enter);
  expect(swapEndsStance(e, c)).toBe(true);
  act(e, c, 'swap');
  expect(inPointBlank(c)).toBe(false);
});

test('switching bows updates what the stance does and a grabbed failed swap leaves it intact', () => {
  const { e, c, wolf, preview, action } = lane('shortbow', 10, new LoadedDice([d20(1)]), 'longbow');
  act(e, c, enter);
  expect(swapEndsStance(e, c)).toBe(false);
  act(e, c, 'swap');
  expect(inPointBlank(c)).toBe(true);
  expect(pointBlankText(c.attacks)).toContain('Longbow ignores');
  expect(preview('strike:main:longbow').also).toBe('Point Blank ignores volley');
  drive(e.afflict(c, 'grabbed', 1, wolf));
  expect(action('swap').grabCheck).toBe(true);
  act(e, c, 'swap');
  expect(c.attacks[0]?.name).toBe('Longbow');
  expect(inPointBlank(c)).toBe(true);
});

test('a disrupted switch to melee cannot end the stance', () => {
  const { e, c, wolf } = lane('shortbow', 5, new LoadedDice([d20(1)]));
  act(e, c, enter);
  drive(e.afflict(c, 'grabbed', 1, wolf));
  act(e, c, 'swap');
  expect(inPointBlank(c)).toBe(true);
  expect(c.attacks[0]?.name).toBe('Shortbow');
});

test('Dismiss takes one action even when restrained, and re-entry waits until next turn', () => {
  const { e, c, wolf, action } = lane();
  drive(e.afflict(c, 'restrained', 1, wolf));
  act(e, c, enter);
  expect(action(dismiss)).toMatchObject({ cost: 1, blocked: null, provokes: false, grabCheck: false });
  act(e, c, dismiss);
  expect(inPointBlank(c)).toBe(false);
  expect(action(enter).blocked).toBe('Available next turn');
  act(e, c, enter);
  expect(c.turn.actions).toBe(1);
  c.turn = freshTurn();
  act(e, c, enter);
  expect(inPointBlank(c)).toBe(true);
  c.turn = freshTurn();
  act(e, c, dismiss);
  expect(action(enter).blocked).toBeNull();
});

test('going prone keeps the stance and Take Cover, a shot ends only cover', () => {
  const { e, c, shoot } = lane();
  act(e, c, 'drop-prone');
  act(e, c, 'take-cover');
  act(e, c, enter);
  expect(c.effects.map(f => f.id)).toEqual(expect.arrayContaining(['point-blank', 'prone', 'cover']));
  c.turn = freshTurn();
  shoot();
  expect(inPointBlank(c)).toBe(true);
  expect(c.effects.some(f => f.id === 'cover')).toBe(false);
});

test.each([1, 4])('rank %i Sleep ends the stance only on unconsciousness', rank => {
  const { e, c, wolf } = lane();
  act(e, c, enter);
  drive(castSleep(e, wolf, c, rank, 2));
  expect(inPointBlank(c)).toBe(true);
  drive(castSleep(e, wolf, c, rank, 1));
  expect(condition(c, 'unconscious')).toBe(1);
  expect(inPointBlank(c)).toBe(false);
  drive(wake(e, c));
  expect(inPointBlank(c)).toBe(false);
});

test('Orc Ferocity keeps the stance through a lethal hit, falling and healing does not', () => {
  const { e, c, wolf } = lane();
  c.feats.add('orc-ferocity');
  act(e, c, enter);
  const hit = () => drive(e.harm(c, [{ type: 'piercing', amount: c.hp }], wolf));
  hit();
  expect(c.hp).toBe(1);
  expect(inPointBlank(c)).toBe(true);
  hit();
  expect(c.dying).toBe(2);
  expect(inPointBlank(c)).toBe(false);
  drive(e.heal(c, 10));
  expect(inPointBlank(c)).toBe(false);
});

test('a lone archer leaves the stance when the encounter ends', () => {
  const { e, c, wolf } = lane();
  act(e, c, enter);
  wolf.hp = 1;
  expect(drive(e.run(), autoplay(e)).result).toBe('party');
  expect(inPointBlank(c)).toBe(false);
});

test.each(['longbow', 'shortbow', 'crossbow'])('autoplay only sets up a useful %s shot with actions to spare', weapon => {
  const { e, c, wolf, strike } = lane(weapon, 20);
  expect(decide(e, c)).toEqual({ action: enter });
  c.turn.actions = 1;
  expect(decide(e, c).action).toBe(strike);
  c.turn.actions = 3;
  wolf.hp = 1;
  expect(decide(e, c).action).toBe(strike);
  wolf.hp = wolf.maxHp;
  wolf.pos.x = 2 + (c.attacks[0]!.volley ?? c.attacks[0]!.range!) / 5;
  expect(decide(e, c).action).toBe(strike);
});

test.each([true, false])('saved stances keep their original duration and available actions · modern %s', modern => {
  const { pointBlank, ...older } = FIGHT_RULES;
  const line = new Timeline({
    ...older, ...(modern && { pointBlank }), scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build: fighter, at: { x: 9, y: 6 } }, { build: PREMADES[1]!, at: { x: 8, y: 6 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 4 } }, { id: 'goblin-warrior', at: { x: 11, y: 6 } }],
  }, [{ action: enter }]);
  expect(playable(line.save())).toBe(true);
  const back = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, back]) {
    expect(t.canAnswer({ action: dismiss })).toBe(modern);
    t.answer({ action: 'swap' });
    while ('event' in t.step) t.proceed();
    expect(inPointBlank(t.e.get(fighter.id))).toBe(!modern);
  }
  expect(back.save()).toEqual(line.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
