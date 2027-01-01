import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';

const shield = 'cast:shield:0';
const priest = PREMADES.find(b => b.id === 'brannoch')!;

function duel(level: number) {
  const c = toCreature({ ...PREMADES.find(b => b.id === 'ilyrene')!, level });
  const enemy = foe('rift-adept');
  const e = arena([[c, 4, 6], [enemy, 4, 2]]);
  const action = () => actionsFor(e, c).find(a => a.id === shield)!;
  return { c, enemy, e, action };
}

test.each([5, 5, 5, 5, 10, 10, 10, 10, 15, 15].map((hardness, i) => ({ level: i + 1, hardness })))(
  'at level $level the spellbook, cast, active effect and block agree on Hardness $hardness', ({ level, hardness }) => {
    const { c, enemy, e, action } = duel(level);
    const before = e.ac(c, enemy).total, hp = c.hp;
    const desc = spellText(SPELLS.shield!, level);
    expect(desc).toContain('Hardness ' + hardness);
    expect(action()).toMatchObject({ desc, cost: 1, badge: 'Block ' + hardness, blocked: null });
    act(e, c, shield);
    expect(e.ac(c, enemy).total).toBe(before + 1);
    expect(c.effects).toContainEqual(expect.objectContaining({ id: 'shield-spell', about: desc }));
    expect(c.turn.actions).toBe(2);
    expect(action()).toMatchObject({ badge: 'Active', blocked: 'Shield is already active' });
    const damage = hardness + 3;
    const { asks, result, events } = drive(e.harm(c, [{ type: 'force', amount: damage }], enemy, { magical: true }));
    expect(asks).toMatchObject([{ name: 'Shield Block', prompt: expect.stringContaining('blocks ' + hardness + ', leaving 3') }]);
    expect(result).toBe(3);
    expect(events).toContainEqual({ t: 'block', magic: true, id: c.id, target: c.id, amount: hardness, source: enemy.id });
    expect(c.hp).toBe(hp - 3);
    expect(c.reaction).toBe(false);
    expect(c.turn.actions).toBe(2);
    expect(e.ac(c, enemy).total).toBe(before);
    expect(action()).toMatchObject({ badge: 'Spent', blocked: 'Spent for this encounter' });
  },
);

test('Shield uses the damage left after resistance and can wait for a bigger hit', () => {
  const { c, enemy, e } = duel(5);
  c.resist.fire = 6;
  act(e, c, shield);
  const fire = (amount: number) => e.harm(c, [{ type: 'fire', amount }], enemy, { magical: true });
  expect(drive(fire(6)).asks).toEqual([]);
  const small = drive(fire(8), () => false);
  expect(small.asks).toMatchObject([{ prompt: expect.stringContaining('2 damage incoming. Shield spell blocks 2, leaving 0') }]);
  expect(small.result).toBe(2);
  expect(c.reaction).toBe(true);
  expect(c.used.has('shield-spell')).toBe(false);
  expect(drive(fire(18)).result).toBe(2);
  expect(drive(fire(18))).toMatchObject({ asks: [], result: 12 });
});

test('a mundane hazard bypasses Shield, a physical Strike can be blocked without a held shield or feat', () => {
  const { c, enemy, e } = duel(5);
  const damage = [{ type: 'piercing', amount: 7 }] as const;
  act(e, c, shield);
  expect(drive(e.harm(c, [...damage], undefined))).toMatchObject({ asks: [], result: 7 });
  expect(drive(e.harm(c, [...damage], enemy, { strike: true }))).toMatchObject({ asks: [{ name: 'Shield Block' }], result: 0 });
});

test.each([true, false])('only shields eligible for the incoming spell are offered, physical damage %s', physical => {
  const c = toCreature({ ...priest, level: 5 }), enemy = foe('rift-adept');
  const e = arena([[c, 5, 5], [enemy, 5, 6]]);
  act(e, c, 'raise-shield');
  act(e, c, shield);
  if (!physical) c.resist.slashing = 5;
  const { asks, result } = drive(e.harm(c, [{ type: 'slashing', amount: 5 }, { type: 'fire', amount: 8 }], enemy,
    { spellAttack: true, magical: true }));
  expect(asks).toHaveLength(1);
  if (physical) expect(asks[0]).toMatchObject({ blocks: [{ action: 'block-spell' }, { action: 'block-held' }] });
  else expect(asks[0]).not.toHaveProperty('blocks');
  expect(result).toBe(physical ? 3 : 0);
  expect(c.shield!.hp).toBe(20);
  expect(c.used.has('shield-spell')).toBe(true);
});

test.each([true, false])('Guard Ally can intercept after the rider passes on both shields, pass %s', pass => {
  const c = toCreature({ ...priest, level: 5 }), guard = hero('maren'), enemy = foe('orc-veteran');
  const e = arena([[c, 5, 5], [guard, 4, 5], [enemy, 5, 6]]);
  act(e, guard, 'guard-ally', { creatures: [c.id] });
  act(e, c, 'raise-shield');
  act(e, c, shield);
  const { asks, result } = drive(e.harm(c, [{ type: 'piercing', amount: 12 }], enemy, { strike: true }), a => a.id === guard.id || !pass);
  expect(asks.map(a => a.id)).toEqual(pass ? [c.id, guard.id] : [c.id]);
  expect(c.reaction).toBe(pass);
  expect(guard.reaction).toBe(!pass);
  expect(guard.shield!.hp).toBe(pass ? 13 : 20);
  expect(c.shield!.hp).toBe(20);
  expect(result).toBe(pass ? 7 : 2);
});

test('with no reaction the spell still protects AC, including when cast with occupied hands', () => {
  const c = hero('brannoch'), enemy = foe('orc-veteran');
  const e = arena([[c, 5, 5], [enemy, 5, 6]]);
  const ac = e.ac(c, enemy).total;
  e.spendReaction(c);
  expect(actionsFor(e, c).find(a => a.id === shield)).toMatchObject({ badge: 'AC only', desc: expect.stringContaining('No reaction left') });
  act(e, c, shield);
  expect(e.ac(c, enemy).total).toBe(ac + 1);
  expect(drive(e.harm(c, [{ type: 'fire', amount: 7 }], enemy, { magical: true }))).toMatchObject({ asks: [], result: 7 });
  expect(c.used.has('shield-spell')).toBe(false);
});

test('casting Shield keeps prone cover and uses the best circumstance bonus for this attack', () => {
  const c = hero('brannoch'), archer = foe('archer-sentry');
  const e = arena([[c, 3, 5], [archer, 11, 5]]);
  drive(e.afflict(c, 'prone', 1, archer));
  act(e, c, 'take-cover');
  const ac = () => archer.attacks.map(a => e.ac(c, archer, a).total);
  const [melee, ranged] = ac();
  act(e, c, shield);
  expect(ac()).toEqual([melee! + 1, ranged]);
  expect(c.effects.some(f => f.id === 'cover')).toBe(true);
});

test('a wounded wizard prefers a heightened Shield to a resisted barrage while a reaction remains', () => {
  const { c, enemy, e } = duel(9);
  c.hp = Math.floor(c.maxHp / 2);
  c.turn.actions = 1;
  expect(decide(e, c).action).toBe('cast:force-barrage:0');
  enemy.resist.force = 5;
  expect(decide(e, c).action).toBe(shield);
  e.spendReaction(c);
  expect(decide(e, c).action).toBe('cast:force-barrage:0');
});

test.each([4, 14, 15, 19])('on a tie automatic blocks preserve the spell unless %i damage would break the shield', amount => {
  const c = hero('brannoch'), enemy = foe('orc-veteran');
  const e = arena([[c, 5, 5], [enemy, 5, 6]]);
  act(e, c, 'raise-shield');
  expect(actionsFor(e, c).find(a => a.id === shield)?.desc).toContain('Only your highest circumstance bonus counts');
  act(e, c, shield);
  const { asks, result } = drive(e.harm(c, [{ type: 'slashing', amount }], enemy, { strike: true }));
  expect(asks).toHaveLength(1);
  expect(result).toBe(Math.max(0, amount - 5));
  expect(c.shield!.hp).toBe(amount >= 15 ? 20 : 20 - result);
  expect(c.used.has('shield-spell')).toBe(amount >= 15);
});

function incoming(modern: boolean) {
  const { spellShield, ...previous } = FIGHT_RULES;
  return new Timeline({
    ...(modern ? FIGHT_RULES : previous), scene: 'metro', time: 'night', seed: 5, challenge: 'normal',
    party: [{ build: { ...priest, level: 5 }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', at: { x: 9, y: 5 }, against: 5 }],
  }, [{ action: shield }, { action: 'raise-shield' }, { action: 'end' }]);
}

test.each([
  { choice: true, hp: 52, steel: 20, spent: true },
  { choice: { action: 'block-spell' }, hp: 52, steel: 20, spent: true },
  { choice: { action: 'block-held' }, hp: 47, steel: 7, spent: false },
  { choice: false, hp: 42, steel: 20, spent: false },
])('a single shield decision survives Continue and undo, leaving $hp HP and $steel shield HP (answer $choice)', ({ choice, hp, steel, spent }) => {
  const t = incoming(true);
  expect(t.step).toMatchObject({ ask: { blocks: [
    { action: 'block-spell', blocked: 10 }, { action: 'block-held', blocked: 5, hp: 7, broken: true },
  ] } });
  expect(t.canAnswer({ action: 'end' })).toBe(false);
  expect(t.canAnswer({ action: 'block-spell', target: { creatures: [priest.id] } })).toBe(false);
  expect(t.canAnswer(choice)).toBe(true);
  t.answer(choice);
  while ('event' in t.step) t.proceed();
  expect(t.step).toMatchObject({ ask: { kind: 'turn' } });
  expect(t.canAnswer({ action: 'block-held' })).toBe(false);
  const back = Timeline.resume(structuredClone(t.save()));
  expect(back.save()).toEqual(t.save());
  const c = back.heroes[0]!;
  expect(c.hp).toBe(hp);
  expect(c.shield!.hp).toBe(steel);
  expect(c.used.has('shield-spell')).toBe(spent);
  expect(c.effects.some(f => f.id === 'shield-spell')).toBe(false);
  expect(back.mark).toBe(-695776862);
  back.replay(undefined, 3, true);
  expect(back.step).toEqual(incoming(true).step);
  expect(back.heroes[0]!.shield!.hp).toBe(20);
  expect(back.heroes[0]!.used.has('shield-spell')).toBe(false);
});

test('an older replay keeps two separate yes/no prompts and the original Hardness 5', () => {
  const t = incoming(false);
  expect(t.step).toMatchObject({ ask: { prompt: expect.stringContaining('Steel Shield 20 → 7') } });
  expect(t.canAnswer({ action: 'block-held' })).toBe(false);
  t.answer(false);
  const back = Timeline.resume(structuredClone(t.save()));
  expect(back.step).toMatchObject({ ask: { prompt: expect.stringContaining('Shield spell blocks 5, leaving 13') } });
  expect(back.canAnswer({ action: 'block-spell' })).toBe(false);
  back.answer(true);
  const end = Timeline.resume(structuredClone(back.save()));
  expect(end.answers).toHaveLength(5);
  expect(end.heroes[0]).toMatchObject({ hp: 47, shield: { hp: 20 } });
  expect(end.heroes[0]!.used.has('shield-spell')).toBe(true);
  expect(end.mark).toBe(-695776862);
});
