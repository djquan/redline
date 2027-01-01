import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Build, toCreature } from '../../src/rules/character';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { burnAtTurnEnd, fireRisk, lightGround } from '../../src/rules/fire-ray';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const ray = 'cast:fire-ray:0';
const cleric = (level: number): Build => ({
  ...PREMADES.find(b => b.id === 'brannoch')!, level, subclass: 'cloistered', domain: 'fire', armor: 'clothing',
  hands: { main: 'mace', off: 'steel-shield' },
});
const d6s = (count: number, value: number) => Array.from({ length: count }, (): [number, number] => [value, 6]);

test.each([1, 1, 2, 2, 3, 3, 4, 4, 5, 5].map((rank, i) => ({ level: i + 1, rank })))(
  'at level $level the spellbook, attack preview, hit and floor all use rank $rank', ({ level, rank }) => {
    const c = toCreature(cleric(level)), brute = foe('zombie-brute');
    const dice = new LoadedDice([...d6s(rank * 2, 3), d20(10), ...d6s(rank, 4)]);
    const e = arena([[c, 4, 3], [brute, 9, 3]], dice);
    brute.ac = c.caster!.attack + 10;
    const action = actionsFor(e, c).find(a => a.id === ray)!;
    expect(action.desc).toBe(spellText(SPELLS['fire-ray']!, level));
    expect(action.desc).toContain(`${rank * 2}d6 fire`);
    expect(action.preview!(brute)).toMatchObject({
      damage: [7 * rank, 14 * rank], also: expect.stringContaining(rank + 'd6 fire at turn end'),
    });
    act(e, c, ray, { creatures: [brute.id] });
    expect(brute.maxHp - brute.hp).toBe(6 * rank);
    expect(c.turn).toMatchObject({ actions: 1, attacks: 1 });
    expect(c.caster!.focus).toBe(0);
    expect(e.rayFires).toEqual([{
      cells: ['9,3', '10,3', '9,4', '10,4'], rank, dice: rank + 'd6', target: brute.id, source: c.id,
    }]);
    expect(dice.left).toBe(rank);
    drive(burnAtTurnEnd(e, brute));
    expect(brute.maxHp - brute.hp).toBe(10 * rank);
    expect(dice.left).toBe(0);
  },
);

test.each([
  [1, 0, false], [9, 0, true], [10, 12, true], [20, 24, true],
] as const)('attack roll %i doubles only the direct damage on a critical hit and lights the floor on a miss', (die, hit, lit) => {
  const c = toCreature(cleric(5)), t = foe('zombie-brute');
  t.ac = c.caster!.attack + 10;
  const dice = new LoadedDice([...d6s(6, 2), d20(die), ...d6s(lit ? 3 : 0, 3)]);
  const e = arena([[c, 4, 3], [t, 9, 3]], dice);
  act(e, c, ray, { creatures: [t.id] });
  expect(t.hp).toBe(t.maxHp - hit);
  expect(e.rayFires).toHaveLength(Number(lit));
  drive(burnAtTurnEnd(e, t));
  expect(t.hp).toBe(t.maxHp - hit - (lit ? 9 : 0));
  expect(dice.left).toBe(0);
});

test('Burn It! adds one to each instance, before the target resists it', () => {
  const c = toCreature(cleric(3)), t = foe('zombie-brute');
  c.feats.add('burn-it');
  t.resist = { fire: 3 };
  t.ac = c.caster!.attack + 10;
  const e = arena([[c, 4, 3], [t, 9, 3]], new LoadedDice([...d6s(4, 3), d20(10), ...d6s(2, 4)]));
  const action = actionsFor(e, c).find(a => a.id === ray)!;
  expect(action.desc).toContain('4d6+1 fire');
  expect(action.preview!(t)).toMatchObject({ damage: [12, 27] });
  act(e, c, ray, { creatures: [t.id] });
  expect(t.hp).toBe(t.maxHp - 10);
  expect(fireRisk(e, t)).toBe('2d6+1');
  drive(burnAtTurnEnd(e, t));
  expect(t.hp).toBe(t.maxHp - 16);
});

test('the original four squares burn once per occupant, even when the caster falls or the target moves', () => {
  const c = toCreature(cleric(5)), t = foe('zombie-brute'), ally = hero('maren'), other = foe('orc-veteran', 1);
  const dice = new LoadedDice([...d6s(3, 1), ...d6s(3, 2), ...d6s(3, 3)]);
  const e = arena([[c, 2, 3], [t, 6, 6], [ally, 5, 7], [other, 6, 8]], dice);
  drive(lightGround(e, c, t));
  c.dead = true;
  act(e, t, 'step', { point: { x: 7, y: 6 } });
  expect(t.pos).toEqual({ x: 7, y: 6 });
  expect(fireRisk(e, t, { x: 8, y: 6 })).toBeUndefined();
  expect(fireRisk(e, t)).toBe('3d6');
  drive(burnAtTurnEnd(e, t));
  expect(t.hp).toBe(t.maxHp - 3);
  act(e, ally, 'step', { point: { x: 6, y: 6 } });
  act(e, other, 'step', { point: { x: 6, y: 7 } });
  expect(dice.left).toBe(6);
  expect(ally.hp).toBe(ally.maxHp);
  expect(other.hp).toBe(other.maxHp);
  drive(burnAtTurnEnd(e, ally));
  drive(burnAtTurnEnd(e, other));
  expect(ally.hp).toBe(ally.maxHp - 6);
  expect(other.hp).toBe(other.maxHp - 9);
  expect(dice.left).toBe(0);
});

test('walking through the fire is safe, even if the path crosses the whole burning space', () => {
  const c = toCreature(cleric(3)), t = foe('zombie-brute'), ally = hero('maren');
  const e = arena([[c, 3, 4], [t, 7, 6], [ally, 6, 6]], new LoadedDice([]));
  drive(lightGround(e, c, t));
  t.pos = { x: 7, y: 12 };
  drive(e.walk(ally, [ally.pos, { x: 7, y: 6 }, { x: 8, y: 6 }, { x: 9, y: 6 }]));
  drive(burnAtTurnEnd(e, ally));
  drive(burnAtTurnEnd(e, t));
  expect(ally.hp).toBe(ally.maxHp);
  expect(t.hp).toBe(t.maxHp);
  expect(e.rayFires).toHaveLength(1);
});

test('overlapping rays use the highest rank and the most recent source on a tie', () => {
  const a = toCreature(cleric(5)), b = toCreature({ ...cleric(6), id: 'other' }), ally = toCreature({ ...cleric(3), id: 'third' });
  const t = foe('zombie-brute');
  const e = arena([[a, 3, 4], [b, 4, 5], [ally, 5, 6], [t, 7, 6]], new LoadedDice(d6s(3, 2)));
  for (const c of [a, b, ally]) drive(lightGround(e, c, t));
  const { events } = drive(burnAtTurnEnd(e, t));
  expect(events.filter(ev => ev.t === 'hurt')).toMatchObject([{ id: t.id, source: b.id, amount: 6 }]);
});

test('a missed ray can ignite oil, but crossing its fire only triggers oil damage', () => {
  const c = toCreature(cleric(1)), t = foe('orc-veteran'), ally = hero('maren');
  const e = arena([[c, 3, 4], [t, 7, 6], [ally, 7, 7]], new LoadedDice([...d6s(2, 1), d20(9), ...d6s(2, 4)]));
  e.spills.push({ kind: 'oil', cells: new Set(['7,6']), dc: 12 });
  const { events } = act(e, c, ray, { creatures: [t.id] });
  expect(events.filter(ev => ev.t === 'blaze')).toHaveLength(1);
  expect(t.hp).toBe(t.maxHp - 4);
  t.pos = { x: 11, y: 6 };
  act(e, ally, 'step', { point: { x: 7, y: 6 } });
  expect(e.burning(ally)).toBe(true);
  expect(fireRisk(e, ally)).toBe('1d6');
  expect(ally.hp).toBe(ally.maxHp - 4);
});

test('a veteran Steps out of the fire without provoking, even if the last action could have been a Strike', () => {
  const c = toCreature(cleric(5)), m = hero('maren'), t = foe('orc-veteran');
  const e = arena([[t, 6, 6], [m, 6, 7], [c, 3, 6]]);
  t.turn.actions = 1;
  drive(lightGround(e, c, t));
  const cmd = decide(e, t);
  expect(cmd.action).toBe('step');
  expect(fireRisk(e, t, cmd.target!.point)).toBeUndefined();
  expect(e.inReach(t, m, 5, cmd.target!.point)).toBe(true);
  expect(act(e, t, cmd.action, cmd.target).asks).toEqual([]);
  expect(m.reaction).toBe(true);
  expect(fireRisk(e, t)).toBeUndefined();
});

test.each(['immune', 'resistant', 'held', 'mindless'])('no wasted attempt to dodge the floor when %s', reason => {
  const c = toCreature(cleric(3)), t = foe('orc-veteran');
  const e = arena([[t, 6, 6], [c, 6, 7]]);
  t.turn.actions = 1;
  if (reason === 'immune') t.immune = ['fire'];
  if (reason === 'resistant') t.resist = { fire: 12 };
  if (reason === 'held') drive(e.afflict(t, 'restrained', 1, c));
  if (reason === 'mindless') t.traits = [...t.traits, 'mindless'];
  drive(lightGround(e, c, t));
  expect(!!fireRisk(e, t)).toBe(['held', 'mindless'].includes(reason));
  expect(['step', 'stride']).not.toContain(decide(e, t).action);
});

const cast = { action: ray, target: { creatures: ['foe-0'] } }, end = { action: 'end' };

test.each([true, false])('resuming and replaying a large target preserves both rolls and expiry · current rules %s', modern => {
  const { fireRay, ...prior } = FIGHT_RULES;
  const t = new Timeline({
    ...(modern ? FIGHT_RULES : prior), scene: 'metro', time: 'night', seed: 7, challenge: 'normal',
    party: [{ build: cleric(5), at: { x: 9, y: 6 } }], foes: [{ id: 'zombie-brute', at: { x: 9, y: 3 }, against: 5 }],
  }, [cast]);
  const loaded = Timeline.resume(structuredClone(t.save()));
  expect(loaded.e.rayFires).toHaveLength(modern ? 1 : 0);
  expect(loaded.e.get('foe-0').effects.some(f => f.id === 'scorched')).toBe(!modern);
  expect(loaded.e.get('foe-0').hp).toBe(modern ? 117 : 122);
  loaded.answer(end);
  while ('event' in loaded.step) loaded.proceed();
  expect(loaded.mark).toBe(modern ? 1703683426 : 503953283);
  expect(loaded.e.get('foe-0').hp).toBe(modern ? 106 : 121);
  expect(loaded.e.rayFires).toEqual([]);
  expect(Timeline.resume(structuredClone(loaded.save())).save()).toEqual(loaded.save());
  loaded.replay(undefined, 0, true);
  expect(loaded.e.rayFires).toEqual([]);
  expect(loaded.heroes[0]!.caster!.focus).toBe(1);
});

test('the floor still burns a friend after the target dies, and expires at the dead target’s turn', () => {
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [{ build: cleric(5), at: { x: 9, y: 6 } },
      { build: { ...PREMADES.find(b => b.id === 'ilyrene')!, level: 5 }, at: { x: 8, y: 5 } }],
    foes: [{ id: 'giant-rat', at: { x: 9, y: 4 } }, { id: 'zombie-shambler', at: { x: 16, y: 7 } }],
  }, [cast, end, { action: 'step', target: { point: { x: 9, y: 4 } } }, { action: 'cast:shield:0' }, end]);
  expect(t.e.get('foe-0').dead).toBe(true);
  const loaded = Timeline.resume(structuredClone(t.save()));
  expect(loaded.step).toMatchObject({ ask: { id: 'ilyrene', name: 'Shield Block', prompt: expect.stringContaining('11 damage incoming') } });
  expect(loaded.e.rayFires).toHaveLength(1);
  loaded.answer(true);
  while ('event' in loaded.step) loaded.proceed();
  expect(loaded.mark).toBe(-127882392);
  expect(loaded.heroes[1]!.hp).toBe(40);
  expect(loaded.e.rayFires).toEqual([]);
  expect(loaded.e.round).toBe(2);
});
