import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import type { Creature } from '../../src/rules/creature';
import { Encounter } from '../../src/rules/encounter';
import { persistentDamage, persistentRisk, turnEndRisk } from '../../src/rules/persistent';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const goblin = PREMADES.find(b => b.id === 'fizzwick')!;
const dwarf = { ...PREMADES.find(b => b.id === 'brannoch')!, heritage: 'strong-blooded-dwarf' };
const target = (c: Creature) => ({ creatures: [c.id] });

test.each([[1, 1], [2, 1], [3, 1], [4, 2], [5, 2], [9, 4], [10, 5]] as const)('heritage resistance scales at level %i', (level, resist) => {
  const c = toCreature({ ...goblin, level }), priest = toCreature({ ...dwarf, level });
  expect(c.resist).toEqual({ fire: resist });
  expect(priest.resist).toEqual({ poison: resist });
  const e = arena([[c, 3, 3], [priest, 4, 3]]);
  const parts = [{ amount: 6, type: 'fire' }, { amount: 6, type: 'poison' }] as const;
  for (const who of [c, priest]) expect(e.soak(who, [...parts]).total).toBe(12 - resist);
});

test('Strong-Blooded resistance applies to an actual sting separately from the piercing damage', () => {
  const c = toCreature({ ...dwarf, level: 10 }), imp = foe('imp');
  const dice = new LoadedDice([d20(1), [6, 6]]);
  const e = arena([[c, 3, 3], [imp, 4, 3]], dice);
  const { events } = drive(e.land(imp, imp.attacks[0]!, c, [{ amount: 4, type: 'piercing' }], false));
  expect(events.filter(x => x.t === 'hurt')).toMatchObject([{ amount: 4 }, { amount: 1 }]);
  expect(events).toContainEqual(expect.objectContaining({ detail: '6 poison, resists 5 poison' }));
  expect(c.maxHp - c.hp).toBe(5);
  expect(dice.left).toBe(0);
});

test.each([5, 9, 10])('Double Lining keeps the best fire resistance while granting cold resistance at level %i', level => {
  const c = toCreature({ ...goblin, level, learned: ['double-lining'] });
  expect(c.resist).toEqual({ fire: level === 10 ? 5 : 4, cold: 4 });
});

function camp(...rolls: number[]) {
  const c = hero('fizzwick'), ally = hero('maren'), enemy = foe('wolf');
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[c, 3, 3], [ally, 4, 3], [enemy, 7, 3]], dice);
  const help = (helper: Creature, type = 'fire') => actionsFor(e, helper).find(a => a.id === 'assist:' + type);
  const tryHelp = (helper: Creature, patient: Creature, type = 'fire') => act(e, helper, 'assist:' + type, target(patient));
  return { c, ally, enemy, e, dice, help, tryHelp };
}

test('the actions appear only with a removable condition on the same side', () => {
  const { c, ally, enemy, e, help } = camp();
  e.persist(enemy, 'fire', '1d4');
  e.persist(c, 'mental', '1d4');
  expect(help(c)).toBeUndefined();
  expect(help(ally, 'mental')).toBeUndefined();
  e.persist(c, 'fire', '1d6');
  expect(help(ally)).toMatchObject({ cost: 2, badge: '55%', provokes: true });
  expect(aimed(e, ally, help(ally)!, target(enemy))).toBe(false);
  expect(aimed(e, ally, help(ally)!, target(ally))).toBe(false);
  expect(aimed(e, ally, help(ally)!, target(c))).toBe(true);
  ally.pos = { x: 5, y: 3 };
  expect(help(ally)?.blocked).toBe('Stand beside them');
  expect(aimed(e, ally, help(ally)!, target(c))).toBe(false);
  c.dead = true;
  expect(help(ally)).toBeUndefined();
});

test.each([
  ['fire', false, false, 10, '55%'], ['acid', false, false, 15, '30%'],
  ['fire', true, false, 10, '55%'], ['acid', true, false, 10, '55%'],
  ['fire', false, true, 10, '55%'], ['fire', true, true, 5, '80%'], ['acid', true, true, 10, '55%'],
] as const)('%s recovery respects water (%s) and a friend’s help (%s)', (type, water, friend, dc, chance) => {
  const { c, ally, e, help, tryHelp, dice } = camp(dc);
  const helper = friend ? ally : c;
  if (water) e.slicken([helper.pos], 15, 'water');
  e.persist(c, type, '1d6');
  expect(help(helper, type)?.badge).toBe(chance);
  expect(help(helper, type)?.effect!(c)).toContain(chance + ' to end ' + type + ' now · DC ' + dc);
  expect(tryHelp(helper, c, type).events).toContainEqual(expect.objectContaining({ detail: 'flat check ' + dc + ' vs ' + dc }));
  expect(c.persistent).toEqual({});
  expect(c.hp).toBe(c.maxHp);
  expect([helper.turn.actions, helper.turn.attacks, helper.reaction, dice.left]).toEqual([1, 0, true, 0]);
});

test('an adjacent friend can use water under the patient and cannot put out a burning floor', () => {
  const { c, ally, e, help, tryHelp } = camp(10);
  e.grid.at(ally.pos)!.difficult = 'water';
  e.slicken([ally.pos], 15, 'oil').until = e.round + 1;
  e.persist(ally, 'fire', '2');
  expect(help(c)?.effect!(ally)).toContain('Water helps.');
  expect(help(c)?.effect!(ally)).toContain('The floor still burns.');
  tryHelp(c, ally);
  expect(ally.persistent).toEqual({});
  expect(e.burning(ally)).toBe(true);
});

test('one extra check per round belongs to the patient and damage type, even when the helper changes', () => {
  const { c, ally, e, dice, help, tryHelp } = camp(9, 15, 10);
  e.persist(c, 'fire', '2');
  e.persist(c, 'acid', '3');
  e.apply(c, { id: 'inspired', name: 'Hero Point', source: c.id });
  expect(tryHelp(c, c).events).toContainEqual(expect.objectContaining({ detail: 'flat check 9 vs 10' }));
  expect(c.effects.some(x => x.id === 'inspired')).toBe(true);
  expect(c.persistent).toEqual({ fire: '2', acid: '3' });
  expect(help(ally)?.blocked).toBe('Already tried this round');
  expect(tryHelp(ally, c).events).toEqual([]);
  expect(ally.turn.actions).toBe(3);
  expect(help(ally, 'acid')?.blocked).toBeNull();
  tryHelp(ally, c, 'acid');
  expect(c.persistent).toEqual({ fire: '2' });
  expect(help(c, 'fire')?.blocked).toBe('Already tried this round');
  e.round++;
  expect(help(c)?.blocked).toBe('Needs 2 actions');
  c.turn.actions = 3;
  tryHelp(c, c);
  expect(c.persistent).toEqual({});
  expect(dice.left).toBe(0);
});

test('an interrupted attempt spends both actions without consuming the patient’s extra check', () => {
  const { c, ally, enemy, e, help, tryHelp } = camp(4, 10);
  drive(e.afflict(ally, 'grabbed', 1, enemy));
  e.persist(c, 'fire', '2');
  expect(help(ally)?.grabCheck).toBe(true);
  expect(tryHelp(ally, c).events).toContainEqual(expect.objectContaining({ detail: 'flat check 4 vs 5' }));
  expect(ally.turn.actions).toBe(1);
  expect(c.assisted).toBeUndefined();
  tryHelp(c, c);
  expect(c.persistent).toEqual({});
});

test('a critical Reactive Strike disrupts help before rolling the extra check', () => {
  const c = hero('maren'), patient = hero('fizzwick'), orc = foe('orc-veteran');
  const dice = new LoadedDice([d20(20), [1, 8]]);
  const e = arena([[c, 4, 4], [patient, 3, 4], [orc, 5, 4]], dice);
  e.persist(patient, 'fire', '1d6');
  const { events } = act(e, c, 'assist:fire', target(patient), () => false);
  expect(events).toContainEqual(expect.objectContaining({ text: c.name + '’s action is disrupted' }));
  expect(patient.assisted).toBeUndefined();
  expect(patient.persistent).toEqual({ fire: '1d6' });
  expect([c.turn.actions, orc.reaction, dice.left]).toEqual([1, false, 0]);
});

test('restraint blocks treatment and mindless creatures cannot attempt it', () => {
  const { c, ally, enemy, e, help } = camp();
  e.persist(c, 'fire', '2');
  drive(e.afflict(ally, 'restrained', 1, enemy));
  expect(help(ally)?.blocked).toBe('Restrained');
  const zombie = foe('zombie-shambler', 1);
  e.creatures.push(zombie);
  e.persist(zombie, 'fire', '2');
  expect(help(zombie)).toBeUndefined();
});

test('resistance applies once per type, with simultaneous damage and separate recovery rolls', () => {
  const c = hero('fizzwick'), dice = new LoadedDice([[3, 4], [5, 6], d20(10), d20(14)]);
  const e = arena([[c, 3, 3], [foe('wolf'), 4, 3]], dice);
  e.persist(c, 'fire', '1d4+1');
  e.persist(c, 'acid', '1d6');
  c.resist.acid = 2;
  expect(persistentRisk(e, c)).toBe('1–8');
  expect(persistentRisk(e, c, 'fire')).toBe('1–4');
  const { events } = drive(persistentDamage(e, c));
  expect(events.filter(x => x.t === 'hurt')).toMatchObject([{ amount: 6 }]);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 14 vs 15' }));
  expect(c.persistent).toEqual({ acid: '1d6' });
  expect(dice.left).toBe(0);
});

test('turn-end danger includes oil and Fire Ray separately from the fire you can put out', () => {
  const { c, e, tryHelp } = camp(10);
  e.persist(c, 'fire', '1d4+1');
  expect(turnEndRisk(e, c)).toBe('1–4 damage');
  e.slicken([c.pos], 15, 'oil').until = e.round + 1;
  expect(turnEndRisk(e, c)).toBe('1–9 damage');
  e.rayFires.push({ source: 'foe-0', target: c.id, cells: ['3,3'], rank: 1, dice: '1d6' });
  expect(turnEndRisk(e, c)).toBe('1–14 damage');
  tryHelp(c, c);
  expect(turnEndRisk(e, c)).toBe('0–10 damage');
  c.pos = { x: 2, y: 3 };
  expect(turnEndRisk(e, c)).toBeNull();
});

test('a failed attempt leaves the regular check after damage, including the Charhide DC', () => {
  const { c, e, tryHelp, dice } = camp(9, 10);
  e.persist(c, 'fire', '3');
  tryHelp(c, c);
  expect(c.hp).toBe(c.maxHp);
  const { events } = drive(persistentDamage(e, c));
  expect(c.hp).toBe(c.maxHp - 2);
  expect(events.at(-1)).toMatchObject({ detail: 'flat check 10 vs 10' });
  expect(c.persistent).toEqual({});
  expect(dice.left).toBe(0);
});

test('the AI helps a friend in danger and saves its actions when the fire cannot hurt them', () => {
  const { c, e, ally, enemy, help } = camp();
  enemy.pos = { x: 16, y: 3 };
  c.hp = 3;
  e.persist(c, 'fire', '2d6');
  expect(decide(e, ally)).toEqual({ action: 'assist:fire', target: target(c) });
  c.resist.fire = 12;
  expect(persistentRisk(e, c)).toBeNull();
  expect(help(ally)?.effect!(c)).toContain('Fully resisted');
  expect(decide(e, ally).action).not.toBe('assist:fire');
});

test('old saves roll checks between damage types and have no early recovery actions', () => {
  const c = hero('fizzwick'), dice = new LoadedDice([[3, 4], d20(10), [5, 6], d20(14)]);
  const base = arena([[c, 3, 3], [foe('wolf'), 4, 3]], dice);
  const e = new Encounter(base.grid, base.creatures, dice, base.lighting, { rules: {} });
  c.persistent = { fire: '1d4', acid: '1d6' };
  expect(actionsFor(e, c).some(a => a.assist)).toBe(false);
  const { events } = drive(persistentDamage(e, c));
  expect(events.filter(x => x.t === 'hurt')).toMatchObject([{ amount: 2 }, { amount: 5 }]);
  expect(c.persistent).toEqual({ acid: '1d6' });
  expect(dice.left).toBe(0);
});

test.each([false, true])('old fights preserve resistance on both sides including Double Lining, new rules %s', modern => {
  const { heritageResistance, ...old } = FIGHT_RULES;
  const t = new Timeline({
    ...(modern ? FIGHT_RULES : old), scene: 'metro', time: 'night', seed: 1, challenge: 'normal',
    party: [{ build: { ...goblin, level: 10, learned: ['double-lining'] }, at: { x: 9, y: 6 } }],
    foes: [{ id: dwarf.id, build: { ...dwarf, level: 10 }, at: { x: 9, y: 5 } }],
  });
  expect(t.e.get(goblin.id).resist).toEqual({ fire: modern ? 5 : 4, cold: 4 });
  expect(t.e.get('foe-0').resist).toEqual({ poison: modern ? 5 : 1 });
});

test.each([false, true])('scaled resistance and early recovery survive resume, new rules %s', modern => {
  const { heritageResistance, assistedRecovery, ...old } = FIGHT_RULES;
  const t = new Timeline({
    ...(modern ? FIGHT_RULES : old), scene: 'metro', time: 'night', seed: 4, challenge: 'normal',
    party: [{ build: { ...goblin, level: 5 }, at: { x: 9, y: 6 } }],
    foes: [{ id: 'goblin-pyro', at: { x: 9, y: 5 }, against: 5 }],
  }, Array.from({ length: 5 }, () => ({ action: 'end' })));
  const c = t.e.get(goblin.id);
  expect(c.resist.fire).toBe(modern ? 2 : 1);
  const action = { action: 'assist:fire', target: target(c) };
  expect(t.canAnswer(action)).toBe(modern);
  if (modern) {
    t.answer(action);
    while ('event' in t.step) t.proceed();
    expect(c.persistent).toEqual({});
    expect(c.hp).toBe(15);
  }
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(resumed.e.get(c.id)).toMatchObject({ hp: c.hp, resist: c.resist });
  expect(resumed.e.get(c.id).persistent).toEqual(c.persistent);
  expect(resumed.mark).toBe(t.mark);
  expect(resumed.save()).toEqual(t.save());
});
