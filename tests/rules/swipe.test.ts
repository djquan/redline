import { expect, test } from 'vitest';
import { DRILLS } from '../../src/game/drills';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { FightReport } from '../../src/game/tally';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { problems, toCreature } from '../../src/rules/character';
import type { Creature } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const build = { ...PREMADES[0]!, level: 4, learned: ['lunge', 'fleet', 'swipe'], hands: { main: 'battle-axe', off: 'steel-shield' } };
const at = (...foes: Creature[]) => ({ creatures: foes.map(x => x.id) });
const d8 = (n: number): [number, number] => [n, 8];
const d6 = (n: number): [number, number] => [n, 6];

function line(rolls: [number, number][], main = 'battle-axe') {
  const c = toCreature({ ...build, hands: { main } }), a = foe('wolf'), b = foe('wolf', 1);
  const dice = new LoadedDice(rolls);
  const e = arena([[c, 5, 5], [a, 6, 5], [b, 6, 6]], dice);
  a.ac = 18;
  b.ac = 19;
  for (const x of [a, b]) x.hp = x.maxHp = 100;
  const weapon = c.attacks.find(x => x.hand === 'main')!;
  const action = () => actionsFor(e, c).find(x => x.id === 'swipe')!;
  const swipe = (...targets: Creature[]) => act(e, c, 'swipe', at(...targets));
  return { e, c, a, b, dice, weapon, action, swipe };
}

test('Swipe requires one or two distinct foes in reach, adjacent to one another', () => {
  expect(problems(build)).toEqual([]);
  const { e, c, a, b, action, swipe } = line([]);
  expect(action()).toMatchObject({ badge: '2 foes', blocked: null, cost: 2 });
  expect(aimed(e, c, action(), at(a))).toBe(true);
  expect(aimed(e, c, action(), at(a, b))).toBe(true);
  for (const targets of [[], [c], [a, a], [a, c], [a, b, c]]) {
    expect(aimed(e, c, action(), at(...targets))).toBe(false);
    expect(swipe(...targets).events).toEqual([]);
  }
  b.pos = { x: 4, y: 5 };
  expect(action().badge).toBeUndefined();
  expect(aimed(e, c, action(), at(b))).toBe(true);
  expect(swipe(a, b).events).toEqual([]);
  expect(swipe(b, a).events).toEqual([]);
  b.pos = { x: 7, y: 5 };
  expect(swipe(a, b).events).toEqual([]);
  b.pos = { x: 6, y: 6 };
  e.apply(c, { id: 'pacified', name: 'Pacified', source: b.id });
  expect(swipe(a, b).events).toEqual([]);
  expect(c.turn).toMatchObject({ actions: 3, attacks: 0, swings: [], flourish: false });
});

test('a reach weapon checks adjacency at the edges of large bodies, including diagonals', () => {
  const { e, c, a, b, action } = line([], 'glaive');
  a.pos = { x: 3, y: 4 };
  b.pos = { x: 5, y: 6 };
  expect(aimed(e, c, action(), at(a, b))).toBe(false);
  a.size = 'large';
  expect(aimed(e, c, action(), at(a, b))).toBe(true);
  expect(aimed(e, c, action(), at(b, a))).toBe(true);
  a.dead = true;
  expect(aimed(e, c, action(), at(a, b))).toBe(false);
});

test.each([false, true])('every d20 and d8 pair matches both previews and spends one damage roll · reversed %s', reversed => {
  const totals = [0, 0, 0, 0];
  for (let n = 1; n <= 20; n++) for (let face = 1; face <= 8; face++) {
    const { e, c, a, b, action, swipe, dice, weapon } = line(n < 5 ? [d20(n)] : [d20(n), d8(face)]);
    const preview = action().preview!;
    expect(preview(a)).toMatchObject({ bonus: 13, dc: 18, notes: ['+1 sweep'], damage: [8.5, 17] });
    expect(preview(b)).toMatchObject({ bonus: 13, dc: 19, notes: ['+1 sweep'], damage: [8.5, 17] });
    const { events } = reversed ? swipe(b, a) : swipe(a, b);
    const swings = events.filter(x => x.t === 'swing');
    expect(swings).toHaveLength(1);
    expect(swings[0]!.second?.target).toBe(reversed ? a.id : b.id);
    const left = n < 5 ? 0 : n >= 15 ? 2 : 1;
    const right = n < 6 ? 0 : n >= 16 ? 2 : 1;
    expect([100 - a.hp, 100 - b.hp]).toEqual([left * (face + 4), right * (face + 4)]);
    if (left) totals[2 - left]!++;
    if (right) totals[4 - right]!++;
    expect(c.turn.swings).toEqual([{ weapon, targets: reversed ? [b.id, a.id] : [a.id, b.id] }]);
    expect(c.turn).toMatchObject({ actions: 1, attacks: 2, flourish: true });
    expect(e.mapPenalty(c, weapon)).toBe(-10);
    expect(dice.left).toBe(0);
  }
  const { a, b, action } = line([]);
  const forecast = [a, b].flatMap(x => action().preview!(x).odds.slice(0, 2));
  expect(totals.map(n => n / 160)).toEqual(forecast);
});

test('one target still takes the sweep bonus, spends two attacks and locks other flourishes', () => {
  const { c, a, b, action, swipe, dice } = line([d20(5), d8(2)]);
  c.turn.actions = 4;
  const { events } = swipe(a);
  expect(events.find(ev => ev.t === 'swing')?.second).toBeUndefined();
  expect([a.hp, b.hp]).toEqual([94, 100]);
  expect(action().blocked).toBe('One flourish per turn');
  expect(c.turn).toMatchObject({ actions: 2, attacks: 2, flourish: true });
  expect(dice.left).toBe(0);
});

test('the existing penalty applies to both foes and a scimitar builds force only once per swing', () => {
  const { e, c, a, b, weapon, action, swipe, dice } = line([d20(2), d20(12), d6(3)], 'scimitar');
  drive(e.strike(c, weapon, a));
  const preview = action().preview!;
  for (const f of [a, b]) {
    expect(preview(f).bonus).toBe(8);
    expect(preview(f).notes).toEqual(['−5 multiple attacks', '+1 sweep']);
    expect(preview(f).damage).toEqual([8.5, 17]);
  }
  swipe(a, b);
  expect([a.hp, b.hp]).toEqual([92, 92]);
  expect(c.turn.swings).toHaveLength(2);
  expect(c.turn.attacks).toBe(3);
  expect(strikePreview(e, c, weapon, a).damage).toEqual([9.5, 19]);
  expect(dice.left).toBe(0);
});

test('Forceful counts weapon dice from a rune and excludes an extra Vicious Swing die', () => {
  const { e, c, a, b, weapon, dice } = line([d20(1), d20(12), d6(2), d6(3), d6(4)], 'scimitar');
  e.apply(c, { id: 'runic-weapon', name: 'Runic Weapon', source: c.id, weapon, rune: 1 });
  drive(e.strike(c, weapon, a));
  expect(strikePreview(e, c, weapon, b, { extraDie: true }).damage).toEqual([16.5, 33]);
  drive(e.strike(c, weapon, b, { extraDie: true, countAs: 2 }));
  expect(b.hp).toBe(85);
  expect(dice.left).toBe(0);
});

test('a reaction outside your turn borrows neither Sweep nor Forceful from your last turn', () => {
  const { e, c, a, b, weapon, dice } = line([d20(1), d20(1), d20(10), d6(2)], 'scimitar');
  drive(e.strike(c, weapon, a));
  drive(e.strike(c, weapon, a));
  e.active = b;
  const p = strikePreview(e, c, weapon, b, { reaction: true });
  expect(p).toMatchObject({ bonus: 12, damage: [7.5, 15], notes: [] });
  const { result } = drive(e.strike(c, weapon, b, { reaction: true }));
  expect(result.dealt).toBe(6);
  expect(c.turn.swings).toHaveLength(2);
  expect(dice.left).toBe(0);
});

test('another scimitar in either hand or the spare set has its own Sweep and Forceful history', () => {
  const hands = { main: 'scimitar', off: 'scimitar' };
  const c = toCreature({ ...build, hands, altHands: { ...hands } });
  const a = foe('wolf'), b = foe('wolf', 1);
  const e = arena([[c, 5, 5], [a, 6, 5], [b, 6, 6]], new LoadedDice([d20(1)]));
  const main = c.attacks[0]!, off = c.attacks.find(x => x.hand === 'off')!;
  drive(e.strike(c, main, a));
  const preview = (weapon: typeof main) => strikePreview(e, c, weapon, b);
  expect(preview(main).notes).toContain('+1 sweep');
  expect(preview(off).notes).not.toContain('+1 sweep');
  expect(preview(off).damage![0]).toBe(preview(main).damage![0] - 1);
  act(e, c, 'swap');
  expect(c.attacks[0]).not.toBe(main);
  expect(preview(c.attacks[0]!).notes).not.toContain('+1 sweep');
  expect(preview(c.attacks[0]!).damage).toEqual([7.5, 15]);
});

test('a thrown hatchet and a melee swing use the same weapon', () => {
  const { e, c, a, b, weapon } = line([d20(1)], 'hatchet');
  const thrown = c.attacks.find(x => x.id.endsWith(':thrown'))!;
  drive(e.strike(c, thrown, a));
  expect(strikePreview(e, c, weapon, b).notes).toContain('+1 sweep');
  expect(strikePreview(e, c, weapon, a).notes).not.toContain('+1 sweep');
});

test('one critical adds deadly dice only for the target whose AC allowed it', () => {
  const { a, b, swipe, dice } = line([d20(16), d8(3), d8(5)], 'glaive');
  const { events } = swipe(a, b);
  expect(events.find(x => x.t === 'swing')).toMatchObject({ degree: 3, second: { degree: 2 } });
  expect([a.hp, b.hp]).toEqual([81, 93]);
  expect(dice.left).toBe(0);
});

test('critical immunity, weakness and resistance apply separately to shared dice', () => {
  const { a, b, swipe, dice } = line([d20(20), d8(3), d8(5)], 'glaive');
  a.immune = ['critical-hits'];
  a.resist = { slashing: 2 };
  b.weak = { slashing: 3 };
  swipe(a, b);
  expect([a.hp, b.hp]).toEqual([95, 78]);
  expect(dice.left).toBe(0);
});

test('a defender can raise a shield against their own result without changing the other hit', () => {
  const { a, b, swipe, dice } = line([d20(6), d8(4)]);
  a.shield = hero('maren').shield;
  a.feats.add('reactive-shield');
  a.reaction = true;
  const { events } = swipe(a, b);
  expect(a.shield!.raised).toBe(true);
  expect(a.reaction).toBe(false);
  expect(events.find(x => x.t === 'swing')).toMatchObject({ degree: 1, second: { degree: 2 } });
  expect([a.hp, b.hp]).toEqual([100, 92]);
  expect(dice.left).toBe(0);
});

test.each([false, true])('Guidance prompts only once and the choice applies to both targets · spend %s', spend => {
  const { e, c, a, b, dice } = line(spend ? [d20(4), d8(4)] : [d20(4)]);
  b.ac = a.ac;
  e.apply(c, { id: 'guidance', name: 'Guidance', source: c.id, mods: [{ stat: 'attack', type: 'status', value: 1, label: 'guidance' }] });
  const { asks } = act(e, c, 'swipe', at(a, b), () => spend);
  expect(asks).toMatchObject([{ name: 'Guidance', prompt: expect.stringContaining('shared roll') }]);
  expect([a.hp, b.hp]).toEqual(spend ? [92, 92] : [100, 100]);
  expect(c.effects.some(x => x.id === 'guidance')).toBe(!spend);
  expect(dice.left).toBe(0);
});

test('Sure Strike rolls twice for the whole swing and spends Weapon Surge only once', () => {
  const { e, c, a, b, dice, weapon, swipe } = line([d20(1), d20(9), d8(2), d6(4)]);
  e.apply(c, { id: 'sure-strike', name: 'Sure Strike', source: c.id, expires: { when: 'end', who: c.id, turns: 1 } });
  e.apply(c, { id: 'weapon-surge', name: 'Weapon Surge', source: c.id, weapon });
  for (const f of [a, b]) e.apply(f, { id: 'hidden', name: 'Hidden', source: f.id, observers: [c.id] });
  const { events } = swipe(a, b);
  const hits = events.filter(x => x.t === 'log' && x.detail?.includes('Sure Strike rolled 1 and 9'));
  expect(hits).toHaveLength(2);
  expect([a.hp, b.hp]).toEqual([90, 90]);
  expect(c.effects).toEqual([]);
  expect(dice.left).toBe(0);
});

test('a missed flat check loses just one target and the other uses the shared attack', () => {
  const { e, c, a, b, dice, swipe } = line([d20(10), d20(11), d20(10), d8(4)]);
  for (const f of [a, b]) e.apply(f, { id: 'hidden', name: 'Hidden', source: f.id, observers: [c.id] });
  const { events } = swipe(a, b);
  expect(events.find(x => x.t === 'swing')).toMatchObject({ degree: 1, second: { degree: 2 } });
  expect([a.hp, b.hp]).toEqual([100, 92]);
  expect(dice.left).toBe(0);
});

test('both foes face the same hidden attacker before the swing gives away her position', () => {
  const { e, c, a, b, dice, swipe } = line([d20(4), d8(4)]);
  e.apply(c, { id: 'hidden', name: 'Hidden', source: c.id, observers: [a.id, b.id] });
  swipe(a, b);
  expect([a.hp, b.hp]).toEqual([92, 92]);
  expect(e.hiddenFrom(c, b)).toBe(false);
  expect(dice.left).toBe(0);
});

test('Crossfire improves just the marked target and still earns the drill bonus on the second hit', () => {
  const { e, a, b, dice, swipe } = line([d20(4), d8(4)]);
  const caller = hero('pip');
  caller.pos = { x: 8, y: 8 };
  caller.turn.actions = 3;
  e.creatures.push(caller);
  act(e, caller, 'crossfire', at(b));
  expect(b.effects.some(x => x.id === 'crossfire')).toBe(true);
  const { events } = swipe(a, b);
  const swing = events.find(x => x.t === 'swing')!;
  expect(swing).toMatchObject({ degree: 1, second: { degree: 2, crossfire: 3 } });
  expect(DRILLS.find(d => d.id === 'crossfire')!.earns(e, swing)).toBe(true);
  const report = new FightReport();
  for (const ev of events) report.record(e, ev);
  expect(report).toMatchObject({ hits: 1, strikes: 2, dealt: 8 });
  expect(dice.left).toBe(0);
});

test('auto picks a legal pair, leaves a lone foe to a Strike and respects the action budget', () => {
  const { e, c, a, b } = line([]);
  expect(decide(e, c)).toEqual({ action: 'swipe', target: at(a, b) });
  c.turn.actions = 1;
  expect(decide(e, c).action).not.toBe('swipe');
  c.turn.actions = 3;
  b.pos = { x: 4, y: 5 };
  expect(decide(e, c).action).not.toBe('swipe');
});

test.each([true, false])('Continue replays the saved Swipe rules and dice · modern %s', modern => {
  const { swipe, ...older } = FIGHT_RULES;
  const line = new Timeline({
    ...older, ...(modern && { swipe }), scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build, at: { x: 3, y: 7 } }],
    foes: [{ id: 'wolf', at: { x: 4, y: 7 }, against: 4 }, { id: 'goblin-warrior', at: { x: 4, y: 8 }, against: 4 },
      { id: 'goblin-pyro', at: { x: 2, y: 7 }, against: 4 }],
  });
  while ('event' in line.step) line.proceed();
  const [a, b, other] = [0, 1, 2].map(i => line.e.get('foe-' + i)) as [Creature, Creature, Creature];
  expect(line.canAnswer({ action: 'swipe', target: at(a, other) })).toBe(!modern);
  const before = [a.hp, b.hp] as const;
  line.answer({ action: 'swipe', target: at(a, b) });
  while ('event' in line.step) line.proceed();
  expect([before[0] - a.hp, before[1] - b.hp]).toEqual(modern ? [20, 11] : [20, 7]);
  expect(playable(line.save())).toBe(true);
  const resumed = Timeline.resume(structuredClone(line.save()));
  expect(resumed.save()).toEqual(line.save());
  expect(resumed.e.get('maren').turn.swings).toHaveLength(modern ? 1 : 2);
});
