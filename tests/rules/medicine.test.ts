import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { BOONS } from '../../src/rules/boons';
import { type Build, problems, toCreature } from '../../src/rules/character';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const medic: Build = { ...PREMADES[0]!, level: 3, learned: ['lunge', 'fleet'], subclass: 'fighter-acrobatics', background: 'field-medic',
  ancestryBoosts: ['str', 'wis'], backgroundBoosts: ['wis', 'str'], skills: ['stealth', 'survival', 'society'],
  classFeats: ['sudden-charge', 'vicious-swing'], hands: { main: 'longsword' } };
const cleric = { ...PREMADES.find(b => b.id === 'brannoch')!, level: 3 };
const trained = 'battle-medicine', expert = 'battle-medicine:expert';
const d8 = (n: number): [number, number] => [n, 8];

function clinic(rolls: [number, number][] = []) {
  const c = toCreature(medic), patient = toCreature(cleric), enemy = foe('wolf'), dice = new LoadedDice(rolls);
  c.items = {};
  patient.hp = 6;
  const e = arena([[c, 5, 5], [patient, 6, 5], [enemy, 12, 5]], dice);
  const target = { creatures: [patient.id] };
  const down = () => drive(e.harm(patient, [{ amount: patient.hp, type: 'slashing' }], enemy));
  const use = (id: string) => act(e, c, id, target);
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  const preview = (id: string) => action(id).preview!(patient);
  return { e, c, patient, enemy, target, dice, down, use, action, preview };
}

test('the actual expert skill unlocks DC 20, independent of bonuses, kit and level alone', () => {
  expect(problems(medic)).toEqual([]);
  const { e, c, patient } = clinic();
  expect([c.expert, c.skills.medicine, patient.expert]).toEqual(['medicine', 10, 'religion']);
  const novice = toCreature({ ...medic, level: 2 }), carrier = hero('pip');
  BOONS.kit!.grant(carrier);
  for (const other of [patient, novice, carrier]) {
    other.skills.medicine = 15;
    const actions = actionsFor(e, other);
    expect(actions.some(x => x.id === trained)).toBe(true);
    expect(actions.some(x => x.id === expert)).toBe(false);
  }
  c.feats.delete(trained);
  expect(actionsFor(e, c).some(x => x.medicine)).toBe(false);
});

test.each([trained, expert])('%s resolves all twenty rolls with exactly the advertised treatment and one attempt', id => {
  const counts = [0, 0, 0, 0];
  const dc = id === expert ? 20 : 15, bonus = id === expert ? 10 : 0;
  for (let die = 1; die <= 20; die++) {
    const crit = die >= dc, hit = die + 10 >= dc;
    const rolls = crit ? [1, 2, 3, 4] : hit ? [1, 2] : die === 1 ? [5] : [];
    const { c, patient, dice, use, preview } = clinic([d20(die), ...rolls.map(d8)]);
    patient.wounded = 1;
    const p = preview(id);
    expect(p).toMatchObject({ bonus: 10, dc, criticalFailure: 0.05 });
    const before = patient.hp;
    use(id);
    expect(patient.hp - before).toBe(crit ? 10 + bonus : hit ? 3 + bonus : die === 1 ? -5 : 0);
    counts[crit ? 3 : hit ? 2 : die === 1 ? 0 : 1]!++;
    expect(patient.wounded).toBe(1);
    expect(patient.used.has(trained)).toBe(true);
    use(trained);
    use(expert);
    expect([c.turn.actions, dice.left]).toEqual([2, 0]);
  }
  const p = clinic().preview(id);
  expect([p.criticalFailure, p.odds[2] - p.criticalFailure!, p.odds[1], p.odds[0]].map(x => Math.round(x! * 20))).toEqual(counts);
});

test('healing previews cap both outcomes and include unspent bonuses without consuming them', () => {
  const { patient, preview, use } = clinic([d20(10), d8(1), d8(1)]);
  patient.feats.add('house-call');
  patient.feats.add('second-helping');
  expect(preview(expert).also).toBe('Restores 18–32 HP, 20–34 on a critical');
  patient.hp = patient.maxHp - 6;
  expect(preview(expert).also).toBe('Restores 6 HP');
  expect(patient.used.has('second-helping')).toBe(false);
  use(expert);
  expect(patient.hp).toBe(patient.maxHp);
  expect(patient.used.has('second-helping')).toBe(true);
});

test.each(['inspired', 'foretold'])('critical failure odds and the kept die account for %s', id => {
  const lucky = id === 'inspired';
  const { c, patient, preview, use, dice } = clinic([d20(1), d20(10), d8(2), ...(lucky ? [d8(2)] : [])]);
  c.effects.push({ id, source: c.id, name: id });
  expect(preview(expert).criticalFailure).toBeCloseTo(lucky ? 1 / 400 : 39 / 400, 6);
  use(expert);
  expect([patient.hp, dice.left]).toEqual([lucky ? 20 : 4, 0]);
});

test('the harder DC can expose a penalized medic to extra critical failures', () => {
  const { c, preview, use, patient } = clinic([d20(2), d8(2)]);
  c.effects.push({ id: 'frightened', name: 'Frightened', source: c.id, condition: { id: 'frightened', value: 2 } });
  expect(preview(trained)).toMatchObject({ bonus: 8, criticalFailure: 0.05 });
  expect(preview(expert)).toMatchObject({ bonus: 8, criticalFailure: 0.1 });
  use(expert);
  expect(patient.hp).toBe(4);
});

test('a mishap at zero HP increases dying once without moving initiative or knocking them down again', () => {
  const { e, patient, preview, down, use } = clinic([d20(1), d8(8)]);
  down();
  patient.wounded = 2;
  const order = [...e.order];
  expect(preview(expert).risk).toBe('1d8 damage · Dying +1');
  const { events } = use(expert);
  expect(events.filter(x => x.t === 'down')).toHaveLength(0);
  expect(e.order).toEqual(order);
  expect([patient.dying, patient.wounded, condition(patient, 'unconscious')]).toEqual([2, 2, 1]);
});

test('a stable patient who takes damage gains dying with their existing wound', () => {
  const { patient, down, use, preview } = clinic([d20(15), d20(1), d8(1)]);
  down();
  use('first-aid');
  expect([patient.dying, patient.wounded]).toEqual([0, 1]);
  expect(preview(trained).risk).toBe('1d8 damage · Dying 2');
  use(trained);
  expect([patient.dying, patient.wounded]).toEqual([2, 1]);
});

test('fully resisted damage at zero leaves dying unchanged', () => {
  const { patient, down, use, preview } = clinic([d20(1), d8(2)]);
  down();
  patient.resist.slashing = 8;
  expect(preview(trained).risk).toBe('No damage');
  patient.resist.slashing = 2;
  expect(preview(trained).risk).toBe('0–6 damage · Dying +1 if hurt');
  use(trained);
  expect(patient.dying).toBe(1);
});

test.each([true, false])('lethal treatment offers the ordinary Hero Point rescue · accept %s', accept => {
  const { e, c, patient, preview, down, target } = clinic([d20(1), d8(5)]);
  down();
  patient.dying = 3;
  patient.heroPoints = 2;
  expect(preview(trained).risk).toContain('Can kill');
  const { asks } = act(e, c, trained, target, () => accept);
  expect(asks).toMatchObject([{ name: 'Hero Point', id: patient.id }]);
  expect([patient.dead, patient.dying, patient.heroPoints]).toEqual(accept ? [false, 0, 0] : [true, 4, 2]);
});

test('expert healing on a dying patient wakes them prone, spending one action and adding one wound', () => {
  const { c, patient, down, use } = clinic([d20(10), d8(8), d8(7)]);
  down();
  use(expert);
  expect([patient.hp, patient.dying, patient.wounded, c.turn.actions]).toEqual([25, 0, 1, 2]);
  expect([condition(patient, 'prone'), condition(patient, 'unconscious')]).toEqual([1, 0]);
});

test('a medic steps out of a guard’s reach without abandoning a dying patient', () => {
  const { e, c, target, down } = clinic();
  down();
  const guard = foe('ruffian-foe', 1);
  guard.pos = { x: 4, y: 5 };
  e.creatures.push(guard);
  expect(e.threats(c)).toEqual([guard]);
  const move = decide(e, c);
  expect(move.action).toBe('step');
  act(e, c, move.action, move.target);
  expect(e.threats(c)).toHaveLength(0);
  expect(decide(e, c)).toEqual({ action: trained, target });
});

test('expert treatment requires a hand, a valid target and a successful manipulate check', () => {
  const { c, patient, use, action, dice } = clinic([d20(2)]);
  c.freeHand = false;
  expect(action(expert).blocked).toBe('Needs a free hand');
  use(expert);
  c.freeHand = true;
  patient.pos.x++;
  use(expert);
  expect(c.turn.actions).toBe(3);
  patient.pos.x--;
  c.effects.push({ id: 'grabbed', name: 'Grabbed', source: 'foe-0', condition: { id: 'grabbed', value: 1 } });
  expect(action(expert)).toMatchObject({ grabCheck: true, provokes: true });
  use(expert);
  expect([c.turn.actions, patient.used.has(trained), dice.left]).toEqual([2, false, 0]);
});

test('a medic can treat two patients on the same turn, including themselves', () => {
  const { e, c, patient, use } = clinic([d20(10), d8(1), d8(1), d20(10), d8(1), d8(1)]);
  c.hp = 1;
  use(expert);
  act(e, c, trained, { creatures: [c.id] });
  expect([c.hp, patient.hp, c.turn.actions]).toEqual([3, 18, 1]);
});

test('auto chooses more healing for a serious injury, a safer roll for rescue and a certain potion first', () => {
  const { e, c, down, target, patient, enemy } = clinic();
  expect(decide(e, c)).toEqual({ action: expert, target });
  down();
  enemy.pos = { x: 7, y: 5 };
  expect(decide(e, c)).toEqual({ action: trained, target });
  c.items['healing-potion'] = 1;
  expect(decide(e, c)).toEqual({ action: 'item:healing-potion', target });
  patient.used.add(trained);
  c.items = {};
  enemy.pos.x = 12;
  expect(decide(e, c)).toEqual({ action: 'first-aid', target });
  patient.dying = 3;
  expect(decide(e, c).action).not.toBe('first-aid');
});

function savedClinic(modern: boolean, down: boolean) {
  const { medicine, ...older } = FIGHT_RULES;
  const t = new Timeline({
    ...older, ...(modern && { medicine }), scene: 'metro', time: 'night', seed: down ? 172 : 2, challenge: 'normal',
    party: [{ build: medic, at: { x: 3, y: 7 }, state: { hp: 37, items: {} } },
      { build: cleric, at: { x: 4, y: 7 }, state: { hp: down ? 1 : 6, items: {} } }],
    foes: [{ id: down ? 'orc-scrapper' : 'wolf', at: { x: down ? 5 : 10, y: 7 }, against: 3 }],
  });
  while ('event' in t.step) t.proceed();
  return t;
}

test.each([true, false])('saved fights remember the available DCs and replay the same dice · modern %s', modern => {
  const t = savedClinic(modern, false);
  const target = { creatures: ['brannoch'] };
  expect(t.canAnswer({ action: expert, target })).toBe(modern);
  expect(decide(t.e, t.e.get('maren')).action).toBe(modern ? expert : 'sudden-charge');
  t.answer({ action: modern ? expert : trained, target });
  while ('event' in t.step) t.proceed();
  expect(t.e.get('brannoch').hp).toBe(modern ? 30 : 20);
  expect(playable(t.save())).toBe(true);
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(resumed.save()).toEqual(t.save());
  expect(resumed.e.get('brannoch').hp).toBe(modern ? 30 : 20);
  expect(resumed.canAnswer({ action: trained, target })).toBe(false);
});

test.each([true, false])('a saved critical failure at zero HP preserves its original dying rules · modern %s', modern => {
  const t = savedClinic(modern, true);
  expect(t.e.get('brannoch').dying).toBe(1);
  t.answer({ action: trained, target: { creatures: ['brannoch'] } });
  while ('event' in t.step) t.proceed();
  expect(t.e.get('brannoch').dying).toBe(modern ? 2 : 1);
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(playable(t.save())).toBe(true);
  expect(resumed.save()).toEqual(t.save());
  expect(resumed.e.get('brannoch').dying).toBe(modern ? 2 : 1);
});
