import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed, odds } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition, fortune } from '../../src/rules/creature';
import { hideCat } from '../../src/rules/masterworks';
import { PREMADES } from '../../src/rules/premades';
import { hideChecks, seekScan, seekTargets } from '../../src/rules/stealth';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const at = (x: number, y = 6) => ({ point: { x, y } });

function bench(...rolls: number[]) {
  const c = hero('grukka'), f = foe('cultist'), dice = new LoadedDice([20, ...rolls].map(d20));
  const e = arena([[c, 4, 6], [f, 9, 6]], dice);
  e.grid.at(at(8).point)!.cover = true;
  const find = () => actionsFor(e, c).find(a => a.id === 'seek');
  expect(find()).toBeUndefined();
  act(e, f, 'hide');
  expect(e.hiddenFrom(f, c)).toBe(true);
  const search = () => act(e, c, 'seek', at(9));
  const check = () => seekScan(e, c, f.pos).checks[0]!;
  return { c, f, e, dice, find, search, check };
}

test('one scan uses one die for the cone, including its edge, and only the seeker sees the successes', () => {
  const c = hero('grukka'), friend = hero('maren');
  const a = foe('cultist'), b = foe('cultist', 1), edge = foe('cultist', 2), outside = foe('cultist', 3);
  const dice = new LoadedDice([20, 20, 20, 20, 10].map(d20));
  const e = arena([[c, 6, 6], [friend, 6, 5], [a, 12, 6], [b, 11, 8], [edge, 10, 10], [outside, 8, 9]], dice);
  e.lighting.dim = true;
  c.vision = 'normal';
  b.skills.stealth++;
  for (const x of [a, b, edge, outside]) act(e, x, 'hide');
  const { checks } = seekScan(e, c, a.pos);
  expect(checks.map(x => [x.target, x.bonus, x.dc])).toEqual([[a, 6, 16], [b, 6, 17], [edge, 6, 16]]);
  expect(dice.left).toBe(1);
  expect(e.flatDc(c, a)).toBe(11);
  const { events } = act(e, c, 'seek', { point: a.pos });
  expect(dice.left).toBe(0);
  expect([a, b, edge, outside].map(x => e.hiddenFrom(x, c))).toEqual([false, true, false, true]);
  expect([a, b, edge, outside].every(x => e.hiddenFrom(x, friend))).toBe(true);
  expect(e.flatDc(c, a)).toBe(5);
  expect(e.flatDc(friend, a)).toBe(11);
  expect(events.filter(x => x.t === 'float').map(x => x.id)).toEqual([a.id, edge.id]);
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('Stealth DC 16 · still concealed') }));
  expect(c.turn).toMatchObject({ actions: 2, attacks: 0 });
});

test('rejects invalid, empty, distant and blocked scans without using dice, actions or a Hero Point', () => {
  const { c, f, e, find, dice } = bench(20);
  act(e, c, 'hero-point');
  for (const target of [{}, { creatures: [f.id] }, at(4), at(3), at(0, 0), at(20), at(5.1), at(NaN), at(6, 12)]) {
    expect(aimed(e, c, find()!, target)).toBe(false);
    act(e, c, 'seek', target);
  }
  f.pos = at(11).point;
  expect(seekTargets(e, c)).toHaveLength(0);
  expect(find()!.blocked).toContain('30 feet');
  act(e, c, 'seek', at(11));
  f.pos = at(10).point;
  expect(seekTargets(e, c)).toEqual([f]);
  e.grid.at(at(7).point)!.sight = true;
  expect(seekScan(e, c, f.pos).cells).not.toContainEqual(f.pos);
  expect(find()!.blocked).toContain('line of sight');
  act(e, c, 'seek', at(10));
  expect(c.turn.actions).toBe(3);
  expect(fortune(c)).toBe(1);
  expect(dice.left).toBe(1);
});

test('blindness prevents a visual search, while restraint and being dazzled still allow it', () => {
  const { c, e, f, find, check, search, dice } = bench(12);
  drive(e.afflict(c, 'blinded', 1, f));
  expect(find()!.blocked).toContain('Blinded');
  search();
  expect(c.turn.actions).toBe(3);
  e.drop(c, 'blinded');
  drive(e.afflict(c, 'dazzled', 1, f));
  drive(e.afflict(c, 'restrained', 1, f));
  expect(find()).toMatchObject({ blocked: null, grabCheck: false, provokes: false });
  expect(check().concealed).toBe('dazzled');
  search();
  expect(e.flatDc(c, f)).toBe(5);
  expect(e.cover(c, f)).toBe(2);
  expect(dice.left).toBe(0);
  expect(find()).toBeUndefined();
});

test('a marked foe is easier to spot, and the DC tracks cover and the highest Dexterity penalty', () => {
  const { e, c, f, search, check } = bench(20, 12);
  expect(check()).toMatchObject({ bonus: 6, dc: 18, dcNotes: '+2 cover' });
  act(e, c, 'hunt-prey', { creatures: [f.id] });
  act(e, f, 'take-cover');
  expect(e.hiddenFrom(f, c)).toBe(false);
  act(e, f, 'hide');
  expect(check()).toMatchObject({ bonus: 8, notes: '+2 Hunt Prey', dc: 20, dcNotes: '+4 greater cover' });
  drive(e.afflict(f, 'clumsy', 2, c));
  drive(e.afflict(f, 'frightened', 1, c));
  drive(e.afflict(c, 'sickened', 2, f));
  expect(check()).toMatchObject({ bonus: 6, notes: '+2 Hunt Prey, −2 sickened', dc: 18, dcNotes: '+4 greater cover, −2 clumsy' });
  search();
  expect(e.hiddenFrom(f, c)).toBe(false);
  expect(e.cover(c, f)).toBe(4);
});

test('Guidance applies to one Seek, never to the hidden foe’s Stealth DC or a passive Perception DC', () => {
  const c = hero('brannoch'), f = foe('cultist');
  const dice = new LoadedDice([20, 1, 20].map(d20));
  const e = arena([[c, 4, 6], [f, 9, 6]], dice);
  e.grid.at(at(8).point)!.cover = true;
  act(e, c, 'cast:guidance:0', { creatures: [c.id] });
  expect(hideChecks(e, f)[0]!.dc).toBe(10 + c.perception);
  act(e, f, 'hide');
  e.apply(f, { id: 'guidance', name: 'Guidance', source: f.id, mods: [{ stat: 'skill', value: 1, label: 'guidance', type: 'status' }] });
  const check = () => seekScan(e, c, f.pos).checks[0]!;
  expect(check()).toMatchObject({ bonus: c.perception + 1, notes: '+1 guidance', dc: 18 });
  act(e, c, 'seek', at(9));
  expect(check()).toMatchObject({ bonus: c.perception, notes: '', dc: 18 });
  act(e, c, 'seek', at(9));
  expect(f.effects.map(x => x.id)).toEqual(['guidance']);
  expect(dice.left).toBe(0);
});

test.each(['normal', 'inspired', 'foretold', 'cancelled'])('every Seek roll matches the preview · %s', mode => {
  const paired = mode === 'inspired' || mode === 'foretold';
  let wins = 0, chance = 0;
  for (let a = 1; a <= 20; a++) for (let b = 1; b <= (paired ? 20 : 1); b++) {
    const { c, f, e, search, dice, check } = bench(...(paired ? [a, b] : [a]));
    if (mode === 'inspired' || mode === 'cancelled') act(e, c, 'hero-point');
    if (mode === 'foretold' || mode === 'cancelled') e.apply(c, { id: 'foretold', name: 'Foretold', source: f.id });
    const { bonus, dc } = check();
    const [crit, success] = odds(bonus, dc, fortune(c));
    chance = crit + success;
    search();
    wins += Number(!e.hiddenFrom(f, c));
    expect(c.effects.some(x => x.id === 'inspired' || x.id === 'foretold')).toBe(false);
    expect(dice.left).toBe(0);
  }
  expect(wins / (paired ? 400 : 20)).toBeCloseTo(chance);
});

test('Seek breaks the Alley Cat charm only for the observer who finds the rider', () => {
  const c = hero('pip'), a = foe('cultist'), b = foe('cultist', 1);
  const e = arena([[c, 6, 6], [a, 4, 6], [b, 8, 6]], new LoadedDice([d20(20), d20(20)]));
  c.hp = 2;
  drive(hideCat(e, c));
  act(e, a, 'seek', at(6));
  expect(e.hiddenFrom(c, a)).toBe(false);
  expect(e.hiddenFrom(c, b)).toBe(true);
  expect(condition(c, 'hidden')).toBe(1);
  act(e, b, 'seek', at(6));
  expect(condition(c, 'hidden')).toBe(0);
});

test('searching from cover costs your own hiding but leaves the obstacle in place', () => {
  const { e, c, f, search } = bench(20, 20);
  e.grid.at(at(5).point)!.cover = true;
  act(e, c, 'take-cover');
  act(e, c, 'hide');
  expect(e.hiddenFrom(c, f)).toBe(true);
  expect(e.cover(f, c)).toBe(4);
  search();
  expect(e.hiddenFrom(c, f)).toBe(false);
  expect(e.hiddenFrom(f, c)).toBe(false);
  expect(e.cover(f, c)).toBe(4);
  expect(c.turn.actions).toBe(0);
});

test.each([6, 8])('a wizard takes a clear Step if possible and otherwise searches only once · obstacle at %i', wall => {
  const c = hero('ilyrene'), f = foe('cultist'), dice = new LoadedDice([d20(20), d20(1)]);
  const e = arena([[c, 4, 6], [f, 9, 6]], dice);
  e.grid.at(at(wall).point)!.cover = true;
  act(e, f, 'hide');
  const first = decide(e, c);
  expect(first.action).toBe(wall === 6 ? 'step' : 'seek');
  expect(dice.left).toBe(1);
  act(e, c, first.action, first.target);
  expect(e.hiddenFrom(f, c)).toBe(wall === 8);
  expect(decide(e, c).action).toBe(wall === 6 ? 'cast:force-barrage:1' : 'cast:force-bolt:0');
  expect(dice.left).toBe(wall === 6 ? 1 : 0);
});

test('an archer can Seek before shooting and still makes a first attack at full accuracy', () => {
  const c = foe('archer-sentry'), f = hero('maren');
  const e = arena([[c, 4, 6], [f, 9, 6]], new LoadedDice([d20(20), d20(2)]));
  e.grid.at(at(8).point)!.cover = true;
  act(e, f, 'hide');
  const first = decide(e, c);
  expect(first).toEqual({ action: 'seek', target: at(9) });
  act(e, c, first.action, first.target);
  expect(e.hiddenFrom(f, c)).toBe(false);
  expect(decide(e, c)).toEqual({ action: 'strike:m1', target: { creatures: [f.id] } });
  expect(c.turn.attacks).toBe(0);
  expect(c.turn.actions).toBe(2);
});

test.each([8, 9])('a saved search reproduces the result and only new plans accept it · seed %i', seed => {
  const { seek, ...old } = FIGHT_RULES;
  const plan = new Timeline({
    ...old, challenge: 'easy', scene: 'metro', time: 'night', seed,
    party: [{ build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 7, y: 5 } }],
    foes: [{ id: 'archer-sentry', at: { x: 7, y: 9 } }],
  });
  const cmd = { action: 'seek', target: at(7, 9) };
  while ('event' in plan.step) plan.proceed();
  expect(plan.canAnswer(cmd)).toBe(false);
  const t = new Timeline({ ...plan.plan, seek });
  while ('event' in t.step) t.proceed();
  expect(t.canAnswer(cmd)).toBe(true);
  t.answer(cmd);
  const copy = Timeline.resume(structuredClone(t.save()));
  while ('event' in t.step) t.proceed();
  while ('event' in copy.step) copy.proceed();
  expect(copy.e.hiddenFrom(copy.e.get('foe-0'), copy.heroes[0]!)).toBe(seed === 9);
  expect(copy.save()).toEqual(t.save());
  expect(copy.mark).toBe(t.mark);
  expect(copy.heroes[0]!.turn.actions).toBe(2);
});
