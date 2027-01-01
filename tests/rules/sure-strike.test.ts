import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, attackOdds, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { BOONS } from '../../src/rules/boons';
import { carried, carry } from '../../src/rules/carry';
import { problems, toCreature } from '../../src/rules/character';
import { condition, freshTurn, type Creature } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { sureActive, sureShot } from '../../src/rules/sure-strike';
import { act, arena, d20, drive, foe, LoadedDice } from './harness';

const sure = 'cast:sure-strike:0', shot = 'strike:main:crossbow', projectile = 'cast:telekinetic-projectile:0';
const wizard = PREMADES.find(b => b.id === 'ilyrene')!;
const build = { ...wizard, subclass: 'unified', classFeats: ['widen-spell'], spells: ['sure-strike', 'fear'] };
const at = (x: Creature) => ({ creatures: [x.id] });

function range(...rolls: [number, number][]) {
  const c = toCreature({ ...build, hands: { main: 'crossbow' } }), f = foe('cultist');
  const dice = new LoadedDice([d20(20), ...rolls]);
  const e = arena([[c, 4, 4], [f, 8, 4]], dice);
  e.grid.at({ x: 7, y: 4 })!.cover = true;
  act(e, f, 'hide');
  drive(e.afflict(c, 'prone', 1, f));
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  const preview = (id: string) => action(id).preview!(f);
  return { c, f, e, dice, action, preview };
}

test.each([shot, projectile])('%s ignores hidden and prone but keeps the target’s cover', id => {
  const spell = id === projectile;
  const { c, f, e, dice, action, preview } = range(...(spell ? [[2, 6], [4, 6]] as [number, number][] : []),
    d20(1), d20(18), ...(spell ? [] : [[4, 8]] as [number, number][]));
  const before = preview(id);
  expect(before.notes).toEqual(expect.arrayContaining(['−2 prone', 'AC +2 cover', 'Hidden · DC 9 flat check · 40% go wide']));
  expect(action(sure)).toMatchObject({ blocked: null, cost: 1, provokes: false, grabCheck: false });
  act(e, c, sure);
  const after = preview(id);
  expect(after.bonus).toBe(before.bonus + 2);
  expect(after.dc).toBe(before.dc);
  expect(after.odds).toEqual(before.sureOdds);
  expect(after.notes).toEqual(['AC +2 cover', 'Sure Strike · roll twice', 'Ignores prone and hidden']);
  expect(after.sureOdds).toBeUndefined();
  expect(c.turn.attacks).toBe(0);
  expect(action(sure)).toMatchObject({ blocked: 'Once per encounter', badge: 'Spent' });
  const { events } = act(e, c, id, at(f));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('Sure Strike rolled 1 and 18'))).toBe(true);
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('flat check'))).toBe(false);
  expect(condition(c, 'prone')).toBe(1);
  expect(e.hiddenFrom(f, c)).toBe(true);
  expect(c.turn.attacks).toBe(1);
  expect(sureActive(c)).toBe(false);
  expect(dice.left).toBe(0);
});

test.each([shot, projectile])('all 400 pairs of dice for %s match the pre-cast odds and the target forecast', id => {
  const spell = id === projectile;
  let crit = 0, hit = 0;
  const before = range().preview(id);
  for (let first = 1; first <= 20; first++) for (let second = 1; second <= 20; second++) {
    const rolls: [number, number][] = spell ? [[1, 6], [1, 6], d20(first), d20(second)] : [d20(first), d20(second), [1, 8]];
    const { e, c, f, preview } = range(...rolls);
    act(e, c, sure);
    const p = preview(id);
    expect(p.odds).toEqual(before.sureOdds);
    const { events } = act(e, c, id, at(f));
    const log = events.find(ev => ev.t === 'log' && ev.detail?.includes('Sure Strike rolled'));
    expect(log).toMatchObject({ detail: expect.stringContaining('d20 ' + Math.max(first, second) + ' ') });
    const damage = f.maxHp - f.hp;
    if (damage === (spell ? 4 : 2)) crit++;
    else if (damage) hit++;
  }
  expect(before.sureOdds![0]).toBeCloseTo(crit / 400);
  expect(before.sureOdds![1]).toBeCloseTo(hit / 400);
});

test.each(['dazzled', 'blinded'] as const)('%s needs no sight roll, even through a spell attack', impaired => {
  const c = toCreature(build), f = foe('wolf');
  const dice = new LoadedDice([[1, 6], [2, 6], d20(9), d20(1)]);
  const e = arena([[c, 5, 5], [f, 7, 5]], dice);
  drive(e.afflict(c, impaired, 1, f));
  act(e, c, sure);
  act(e, c, projectile, at(f));
  expect(f.maxHp - f.hp).toBe(3);
  expect(dice.left).toBe(0);
});

test.each([10, 110])('at %i feet Sure Strike keeps volley or range, status penalties and multiple attacks', feet => {
  const c = toCreature({ ...build, hands: { main: 'longbow' } }), f = foe('wolf');
  const e = arena([[c, 2, 5], [f, 2 + feet / 5, 5]], new LoadedDice([d20(1), d20(1)]), 30);
  drive(e.afflict(c, 'prone', 1, f));
  drive(e.afflict(c, 'frightened', 1, f));
  c.turn.attacks = 1;
  act(e, c, sure);
  const bow = c.attacks[0]!, penalty = feet > 100 ? 'range' : 'volley';
  const p = strikePreview(e, c, bow, f);
  expect(p.bonus).toBe(bow.bonus - 8);
  expect(p.notes).toEqual(expect.arrayContaining(['−2 ' + penalty, '−5 multiple attacks', '−1 frightened', 'Ignores prone']));
  const { events } = drive(e.strike(c, bow, f));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('−2 ' + penalty))).toBe(true);
});

test('positive circumstance bonuses stay and the Bellwire penalty is ignored exactly once', () => {
  const { c, e, f, dice } = range(d20(12), d20(14), [3, 8]);
  e.apply(c, { id: 'bellwire', name: 'Bellwire', source: f.id });
  const weapon = c.attacks[0]!;
  const bonus = [{ type: 'circumstance' as const, stat: 'attack' as const, value: 2, label: 'aim' }];
  expect(e.attackBonus(c, weapon, f, { bonus }).total).toBe(weapon.bonus - 2);
  act(e, c, sure);
  const forecast = strikePreview(e, c, weapon, f, { bonus });
  expect(forecast.bonus).toBe(weapon.bonus + 2);
  expect(forecast.notes).toContain('Ignores Bellwire and hidden');
  expect(drive(e.strike(c, weapon, f, { bonus })).result.degree).toBeGreaterThanOrEqual(2);
  expect(c.effects.some(x => x.id === 'bellwire')).toBe(false);
  expect(dice.left).toBe(0);
});

test('a saving throw is still subject to hidden and leaves the pending attack ready', () => {
  const { c, e, f, preview, dice } = range(d20(1));
  act(e, c, sure);
  expect(preview('cast:fear:0').missed).toBeCloseTo(0.4);
  act(e, c, 'cast:fear:0', at(f));
  expect(sureActive(c)).toBe(true);
  expect(dice.left).toBe(0);
});

test('a failed manipulate check spends the spell but never rolls an attack', () => {
  const { c, e, f, dice } = range(d20(1));
  drive(e.afflict(c, 'grabbed', 1, f));
  act(e, c, sure);
  act(e, c, projectile, at(f));
  expect(c.turn.attacks).toBe(0);
  expect(sureActive(c)).toBe(true);
  expect(dice.left).toBe(0);
});

test('doing something else first preserves the spell and a rejected attack cannot spend it', () => {
  const { c, e, f, dice } = range(d20(2), d20(2));
  act(e, c, sure);
  expect(act(e, c, shot, at(c)).events).toEqual([]);
  act(e, c, 'cast:shield:0');
  expect(sureActive(c)).toBe(true);
  act(e, c, shot, at(f));
  expect(sureActive(c)).toBe(false);
  expect(c.turn.actions).toBe(0);
  expect(dice.left).toBe(0);
});

test('the second hit of Double Slice returns to ordinary sight, penalties and dice', () => {
  const c = toCreature({ ...build, hands: { main: 'dagger', off: 'dagger' } }), f = foe('wolf');
  const dice = new LoadedDice([d20(1), d20(1), d20(1)]);
  const e = arena([[c, 4, 4], [f, 5, 4]], dice);
  c.feats.add('double-slice');
  drive(e.afflict(c, 'prone', 1, f));
  drive(e.afflict(c, 'dazzled', 1, f));
  act(e, c, sure);
  const second = c.attacks.find(a => a.id === 'off:dagger')!;
  const odds = attackOdds(f, second.bonus - 2, f.ac, 0, 3);
  const pair = actionsFor(e, c).find(a => a.id === 'double-slice')!;
  expect(pair.preview!(f).also).toContain('at ' + Math.round((odds[0] + odds[1]) * 100) + '%');
  const { events } = act(e, c, pair.id, at(f));
  expect(events.filter(ev => ev.t === 'log' && ev.detail?.includes('Sure Strike rolled'))).toHaveLength(1);
  expect(events.some(ev => ev.t === 'log' && ev.detail === 'flat check 1 vs 3')).toBe(true);
  expect(dice.left).toBe(0);
});

test('Hero Point is held for the next roll even if misfortune cancels Sure Strike’s second die', () => {
  const { c, e, f, preview, dice } = range(d20(2), d20(1), d20(17));
  c.heroPoints = 1;
  act(e, c, 'hero-point');
  act(e, c, sure);
  e.apply(c, { id: 'foretold', name: 'Foretold', source: f.id });
  const p = preview(shot);
  expect(p.notes).toContain('Sure Strike cancels misfortune');
  expect(p.odds).toEqual(attackOdds(f, p.bonus, p.dc, 0, 0));
  const { events } = act(e, c, shot, at(f));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('Sure Strike cancels misfortune'))).toBe(true);
  expect(c.effects.some(x => x.id === 'foretold')).toBe(false);
  expect(c.effects.some(x => x.id === 'inspired')).toBe(true);
  expect(drive(e.skillCheck(c, 'arcana', 15)).result.die).toBe(17);
  expect(dice.left).toBe(0);
});

test('Sixpence’s Band lends two dice but never removes the prone penalty or spends a spell', () => {
  const { c, e, f, dice, preview } = range(d20(2), d20(1));
  BOONS.band!.grant(c);
  const p = preview(shot);
  expect(p.notes).toContain('−2 prone');
  expect(p.notes).toContain('rolls twice');
  expect(p.notes.join(' ')).not.toContain('flat check');
  expect(sureActive(c)).toBe(false);
  act(e, c, shot, at(f));
  expect(c.used.has('sure-strike')).toBe(false);
  expect(c.effects.some(x => x.id === 'sure-strike')).toBe(false);
  expect(dice.left).toBe(0);
});

test('the next attack can be a thrown bomb, including a ranged attack from the ground', () => {
  const { c, e, f, dice, preview } = range(d20(2), d20(16));
  c.items['acid-flask'] = 1;
  const before = preview('item:acid-flask');
  act(e, c, sure);
  expect(preview('item:acid-flask').odds).toEqual(before.sureOdds);
  const { events } = act(e, c, 'item:acid-flask', at(f));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('Sure Strike rolled 2 and 16'))).toBe(true);
  expect(f.persistent.acid).toBe('1d6');
  expect(sureActive(c)).toBe(false);
  expect(dice.left).toBe(0);
});

test('Escape counts toward multiple attacks without spending Sure Strike on the check', () => {
  const { c, e, f, dice } = range(d20(19), d20(1), d20(2));
  drive(e.afflict(c, 'grabbed', 1, f));
  act(e, c, sure);
  act(e, c, 'escape');
  expect(sureActive(c)).toBe(true);
  expect(dice.left).toBe(2);
  expect(c.turn.attacks).toBe(1);
  const { events } = act(e, c, shot, at(f));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('−5 multiple attacks'))).toBe(true);
  expect(dice.left).toBe(0);
});

test('ending the turn without attacking loses the effect before the next player acts', () => {
  const c = toCreature(build), ally = toCreature(PREMADES[0]!), f = foe('goblin-warrior');
  const e = arena([[c, 4, 4], [ally, 5, 4], [f, 11, 4]], new LoadedDice([d20(20), d20(10), d20(1)]));
  const fight = e.run();
  let next = fight.next();
  while (!next.done && 'event' in next.value) next = fight.next();
  expect(next.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
  next = fight.next({ action: sure });
  while (!next.done && 'event' in next.value) next = fight.next();
  expect(sureActive(c)).toBe(true);
  next = fight.next({ action: 'end' });
  while (!next.done && 'event' in next.value) next = fight.next();
  expect(next.value).toMatchObject({ ask: { kind: 'turn', id: ally.id } });
  expect(sureActive(c)).toBe(false);
  expect(c.used.has('sure-strike')).toBe(true);
});

test('the spell is unavailable for the rest of the fight even when a wizard recovers its slot', () => {
  const { c, e, action } = range();
  c.caster!.bonded = true;
  act(e, c, sure);
  act(e, c, 'bond:sure-strike');
  expect(c.caster!.spent).toEqual([]);
  c.turn = freshTurn();
  expect(action(sure).blocked).toBe('Once per encounter');
  expect(act(e, c, sure).events).toEqual([]);
  const next = carry(toCreature(build), carried(c)), later = arena([[next, 3, 7]]);
  expect(actionsFor(later, next).find(a => a.id === sure)?.blocked).toBeNull();
});

test('an Enigma bard can use a shared spell slot and does not lose the other one', () => {
  const b = { ...PREMADES.find(p => p.id === 'fizzwick')!, subclass: 'enigma' };
  expect(problems(b)).toEqual([]);
  const c = toCreature(b), f = foe('wolf');
  const e = arena([[c, 4, 4], [f, 8, 4]], new LoadedDice([]));
  const plan = sureShot(e, c, actionsFor(e, c));
  expect(plan?.action.id).toBe(projectile);
  act(e, c, sure);
  expect(c.caster!.slots).toBe(1);
  expect(actionsFor(e, c).find(a => a.id === sure)?.badge).toBe('Spent');
  expect(actionsFor(e, c).find(a => a.spell === 'fear')?.blocked).toBeNull();
});

test('a wizard without an affordable attack gets no speculative forecast', () => {
  const { c, e } = range();
  c.turn.actions = 1;
  expect(sureShot(e, c, actionsFor(e, c))).toBeUndefined();
  c.turn.actions = 2;
  c.loaded['main:crossbow'] = false;
  expect(sureShot(e, c, actionsFor(e, c))).toBeUndefined();
});

test.each([true, false])('an automatic wizard can line up a shot at a hidden archer · threatened %s', threatened => {
  expect(problems(build)).toEqual([]);
  const foes = [{ id: 'archer-sentry', at: { x: 7, y: 9 }, against: 1 }];
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 14, challenge: 'easy',
    party: [{ build, at: { x: 7, y: 5 } }], foes,
  });
  while ('event' in t.step) t.proceed();
  const c = t.e.get('ilyrene');
  if (threatened) {
    const guard = foe('orc-veteran', 1);
    guard.pos = { x: 7, y: 6 };
    t.e.creatures.push(guard);
  }
  const choice = decide(t.e, c);
  if (threatened) {
    expect(choice.action).not.toBe(sure);
    return;
  }
  expect(choice).toEqual({ action: sure });
  t.answer(choice);
  while ('event' in t.step) t.proceed();
  const next = decide(t.e, c);
  expect(next).toEqual({ action: 'cast:hand-of-the-apprentice:0', target: { creatures: ['foe-0'] } });
  expect(t.canAnswer(next)).toBe(true);
});

test.each([true, false])('Continue keeps the original prone modifier and reproduces both dice · modern %s', modern => {
  const { sureStrike, ...older } = FIGHT_RULES;
  const t = new Timeline({
    ...older, ...(modern && { sureStrike }), scene: 'metro', time: 'night', seed: 14, challenge: 'easy',
    party: [{ build: { ...build, hands: { main: 'crossbow' } }, at: { x: 7, y: 5 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 }, against: 1 }],
  }, [{ action: 'drop-prone' }, { action: sure }]);
  expect(playable(t.save())).toBe(true);
  const back = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, back]) {
    const e = line.e, c = e.get('ilyrene'), f = e.get('foe-0');
    const p = actionsFor(e, c).find(a => a.id === shot)!.preview!(f);
    expect(p.bonus).toBe(modern ? 6 : 4);
    expect(line.canAnswer({ action: shot, target: at(f) })).toBe(true);
    const hp = f.hp;
    line.answer({ action: shot, target: at(f) });
    while ('event' in line.step) line.proceed();
    expect(hp - f.hp).toBe(8);
  }
  expect(t.save()).toEqual(back.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
