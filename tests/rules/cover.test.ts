import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { takingCover } from '../../src/rules/cover';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { castSleep } from '../../src/rules/sleep';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

test('ducking behind a low obstacle improves both the attack preview and area saves across it', () => {
  const m = hero('maren'), east = foe('archer-sentry'), south = foe('archer-sentry', 1);
  const e = arena([[m, 6, 8], [east, 11, 8], [south, 6, 13]]);
  const take = () => actionsFor(e, m).find(a => a.id === 'take-cover');
  const armor = () => strikePreview(e, east, east.attacks[0]!, m);
  expect(take()?.blocked).toContain('Nothing');
  e.grid.at({ x: 7, y: 8 })!.cover = true;
  expect(armor().dc).toBe(m.ac + 2);
  expect(e.saveMods(m, 'ref', [], east, east.pos).total).toBe(2);
  expect(e.saveMods(m, 'ref', [], south, south.pos).total).toBe(0);
  act(e, m, 'take-cover');
  expect(m.turn.actions).toBe(2);
  expect(take()).toBeUndefined();
  expect(actionsFor(e, m).find(a => a.id === 'leave-cover')).toMatchObject({ cost: 0, blocked: null });
  expect(armor().dc).toBe(m.ac + 4);
  expect(armor().notes).toContain('AC +4 greater cover');
  expect(e.saveMods(m, 'ref', [], east, east.pos).total).toBe(4);
  expect(e.saveMods(m, 'fort', [], east).total).toBe(0);
  expect(e.ac(m, south).total).toBe(m.ac + 2);
  expect(e.saveMods(m, 'ref', [], south, south.pos).total).toBe(2);
  act(e, m, 'raise-shield');
  expect(armor().dc).toBe(m.ac + 4);
  expect(e.ac(m, south).total).toBe(m.ac + 2);
  drive(e.walk(m, [m.pos, { x: 6, y: 9 }], { forced: true }));
  expect(m.effects.some(x => x.id === 'cover')).toBe(false);
});

test('a body in the way is not a second wall and a shot breaks the stance', () => {
  const p = hero('pip'), ally = hero('maren'), archer = foe('archer-sentry');
  const e = arena([[p, 3, 4], [ally, 6, 4], [archer, 10, 4]]);
  e.grid.at({ x: 3, y: 5 })!.cover = true;
  expect(e.cover(archer, p)).toBe(1);
  act(e, p, 'swap');
  act(e, p, 'take-cover');
  expect(e.ac(p, archer).total).toBe(p.ac + 2);
  expect(e.saveMods(p, 'ref', [], archer, archer.pos).total).toBe(2);
  const bow = actionsFor(e, p).find(a => a.attack?.range === 60)!;
  act(e, p, bow.id, { creatures: [archer.id] });
  expect(e.ac(p, archer).total).toBe(p.ac + 1);
  expect(e.saveMods(p, 'ref', [], archer, archer.pos).total).toBe(0);
});

test.each([true, false])('a save, undo and replay keep the original cover rule · greater %s', modern => {
  const plan: FightPlan = {
    ...(modern && { greaterCover: true as const }), scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: PREMADES[0]!, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 11, y: 8 } }],
  };
  const line = new Timeline(plan);
  line.replay(undefined, 0, true);
  expect(line.canAnswer({ action: 'take-cover' })).toBe(true);
  line.answer({ action: 'take-cover' });
  const save = line.save();
  expect(playable(save)).toBe(true);
  expect(playable({ ...save, plan: { ...plan, greaterCover: 'yes' } } as unknown as typeof save)).toBe(false);
  const back = Timeline.resume(JSON.parse(JSON.stringify(save)));
  expect(back.answers).toEqual([{ action: 'take-cover' }]);
  const protection = () => {
    const m = back.heroes[0]!;
    return back.e.ac(m, back.e.get('foe-0')).total - m.ac;
  };
  expect(protection()).toBe(modern ? 4 : 2);
  back.replay(undefined, 0, true);
  expect(protection()).toBe(2);
  back.answer({ action: 'take-cover' });
  expect(back.save()).toEqual(save);
});

test('moving for cover forecasts the new angle without moving the hero or leaking foes behind walls', () => {
  const m = hero('maren'), east = foe('archer-sentry'), south = foe('archer-sentry', 1);
  const e = arena([[m, 6, 5], [east, 11, 8], [south, 6, 13]]);
  const bench = { x: 6, y: 8 };
  e.grid.at({ x: 7, y: 8 })!.cover = true;
  expect(e.acrossCover(m)).toEqual([]);
  expect(e.acrossCover(m, bench)).toEqual([east]);
  expect(m.pos).toEqual({ x: 6, y: 5 });
  e.grid.at({ x: 9, y: 8 })!.sight = true;
  expect(e.acrossCover(m, bench)).toEqual([]);
});

test('standard cover farther away allows Take Cover, a body or a foe behind a solid wall does not', () => {
  const m = hero('maren'), ally = hero('pip'), archer = foe('archer-sentry');
  const e = arena([[m, 3, 4], [ally, 6, 4], [archer, 10, 4]]);
  const take = () => actionsFor(e, m).find(a => a.id === 'take-cover')!;
  expect(e.cover(archer, m)).toBe(1);
  expect(take().blocked).toContain('Nothing');
  e.grid.at({ x: 7, y: 4 })!.cover = true;
  e.grid.at({ x: 8, y: 4 })!.sight = true;
  expect(take().blocked).toContain('Nothing');
  e.grid.at({ x: 8, y: 4 })!.sight = false;
  expect(take().blocked).toBeNull();
  act(e, m, 'take-cover');
  expect(e.ac(m, archer).total).toBe(m.ac + 4);
  act(e, m, 'leave-cover');
  expect(m.turn.actions).toBe(2);
  expect(e.ac(m, archer).total).toBe(m.ac + 2);
  expect(actionsFor(e, m).some(a => a.id === 'leave-cover')).toBe(false);
  expect(take().blocked).toBeNull();
});

function bench(rider: string, adjacent = false) {
  const c = hero(rider), f = foe('orc-veteran');
  const e = arena([[c, 4, 4], [f, adjacent ? 4 : 8, 5]]);
  e.grid.at({ x: 5, y: 4 })!.cover = true;
  act(e, c, 'take-cover');
  expect(takingCover(c)).toBeDefined();
  return { e, c, f };
}

test('reloading under cover keeps the defense until the shot', () => {
  const c = toCreature({ ...PREMADES[0]!, hands: { main: 'crossbow' } }), f = foe('wight');
  const e = arena([[c, 4, 4], [f, 8, 4]]);
  e.grid.at({ x: 5, y: 4 })!.cover = true;
  c.loaded['main:crossbow'] = false;
  act(e, c, 'take-cover');
  act(e, c, 'reload:main:crossbow');
  expect(c.loaded['main:crossbow']).toBe(true);
  expect(e.cover(f, c)).toBe(4);
  act(e, c, 'strike:main:crossbow', { creatures: [f.id] });
  expect(c.loaded['main:crossbow']).toBe(false);
  expect(e.cover(f, c)).toBe(2);
});

test('a failed Tumble Through keeps cover when the rider never leaves their square', () => {
  const c = hero('pip'), f = foe('wight');
  const e = arena([[c, 4, 4], [f, 4, 5]], new LoadedDice([d20(1)]));
  e.grid.at({ x: 5, y: 4 })!.cover = true;
  act(e, c, 'take-cover');
  act(e, c, 'tumble', { creatures: [f.id] });
  expect(c.turn.actions).toBe(1);
  expect(c.pos).toEqual({ x: 4, y: 4 });
  expect(takingCover(c)).toBeDefined();
});

test.each(['demoralize', 'swap', 'item:healing-potion', 'watch', 'cast:guidance:0', 'cast:frostbite:0', 'cast:electric-arc:0'])(
  '%s keeps cover without an attack or a change of square', id => {
    const { e, c, f } = bench(id.includes('guidance') || id === 'swap' ? 'brannoch' : 'ilyrene');
    c.hp -= 3;
    const a = actionsFor(e, c).find(a => a.id === id)!;
    const self = id === 'item:healing-potion' || id === 'watch' || id.includes('guidance');
    act(e, c, id, a.aim.kind === 'none' ? {} : { creatures: [self ? c.id : f.id] });
    expect(c.turn.actions).toBe(2 - a.cost);
    expect(e.cover(f, c)).toBe(4);
  },
);

test.each(['trip', 'grapple', 'shove', 'escape', 'item:acid-flask', 'cast:ignition:0', 'cast:telekinetic-projectile:0'])(
  '%s ends cover on the attempt', id => {
    const { e, c, f } = bench('ilyrene', true);
    c.items['acid-flask'] = 1;
    if (id === 'escape') drive(e.afflict(c, 'grabbed', 1, f));
    expect(actionsFor(e, c).find(a => a.id === id)?.blocked).toBeNull();
    act(e, c, id, id === 'escape' ? {} : { creatures: [f.id] });
    expect(c.turn.attacks).toBe(1);
    expect(takingCover(c)).toBeUndefined();
  },
);

test.each(['ignition', 'frostbite'])('a disrupted %s still follows the attack trait', spell => {
  const c = hero('ilyrene'), f = foe('zombie-shambler');
  const e = arena([[c, 4, 4], [f, 4, 5]], new LoadedDice([d20(1)]));
  e.grid.at({ x: 5, y: 4 })!.cover = true;
  act(e, c, 'take-cover');
  drive(e.afflict(c, 'grabbed', 1, f));
  const { events } = act(e, c, 'cast:' + spell + ':0', { creatures: [f.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 1 vs 5' }));
  expect(c.turn.attacks).toBe(0);
  expect(!!takingCover(c)).toBe(spell === 'frostbite');
});

test.each([true, false])('a Reactive Strike ends the attacker’s cover only if taken · %s', accept => {
  const { e, c, f } = bench('maren', true);
  const { asks } = drive(e.provoke(f, 'moves'), () => accept);
  expect(asks).toContainEqual(expect.objectContaining({ name: 'Reactive Strike', prompt: expect.stringContaining('ends Take Cover') }));
  expect(!!takingCover(c)).toBe(!accept);
  expect(c.reaction).toBe(!accept);
});

test.each([true, false])('Keep Watch preserves cover until firing · %s', accept => {
  const { e, c, f } = bench('maren');
  f.pos = { x: 4, y: 6 };
  act(e, c, 'watch', { creatures: [c.id] });
  expect(takingCover(c)).toBeDefined();
  const { asks } = drive(e.walk(f, [f.pos, { x: 4, y: 5 }]), () => accept);
  expect(asks).toContainEqual(expect.objectContaining({ name: 'Keep Watch', prompt: expect.stringContaining('ends Take Cover') }));
  expect(!!takingCover(c)).toBe(!accept);
});

test('cover protects against the first reaction before leaving the square, even for a Stride', () => {
  const c = hero('maren'), f = foe('wight');
  f.feats.add('reactive-strike');
  const e = arena([[c, 4, 4], [f, 4, 5]], new LoadedDice([d20(1)]));
  e.grid.at({ x: 5, y: 4 })!.cover = true;
  act(e, c, 'take-cover');
  const { events } = act(e, c, 'stride', { point: { x: 4, y: 3 } });
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('+2 taking cover') }));
  expect(c.pos.y).toBe(3);
  expect(takingCover(c)).toBeUndefined();
});

test('a change of posture keeps terrain cover, and even light sleep ends it', () => {
  const { e, c, f } = bench('maren');
  expect(actionsFor(e, c).find(a => a.id === 'drop-prone')!.desc).toContain('Keep your cover');
  act(e, c, 'drop-prone');
  expect(condition(c, 'prone')).toBe(1);
  expect(e.cover(f, c)).toBe(4);
  act(e, c, 'stand');
  expect(condition(c, 'prone')).toBe(0);
  expect(e.cover(f, c)).toBe(4);
  drive(castSleep(e, f, c, 1, 1));
  expect(condition(c, 'unconscious')).toBe(1);
  expect(takingCover(c)).toBeUndefined();
});

test.each(['step', 'swap', 'fold'])('%s loses the old angle even with cover at the destination', move => {
  const { e, c, f } = bench('maren');
  const at = { x: 4, y: 3 };
  if (move === 'step') act(e, c, move, { point: at });
  if (move === 'fold') drive(e.fold(c, at));
  if (move === 'swap') { f.pos = at; drive(e.swap(c, f)); }
  expect(c.pos).toEqual(at);
  expect(takingCover(c)).toBeUndefined();
});

test('a wounded archer ducks instead of forcing a third shot across an obstacle', () => {
  const c = foe('archer-sentry'), wizard = hero('ilyrene');
  const e = arena([[c, 3, 4], [wizard, 9, 4]]);
  c.hp = 4;
  c.turn.actions = 1;
  c.turn.attacks = 2;
  e.grid.at({ x: 6, y: 4 })!.cover = true;
  expect(decide(e, c)).toEqual({ action: 'take-cover' });
  c.traits.push('mindless');
  expect(decide(e, c).action).not.toBe('take-cover');
  c.traits.pop();
  e.grid.at({ x: 6, y: 4 })!.cover = false;
  expect(decide(e, c).action).not.toBe('take-cover');
});

test.each([true, false])('Frostbite preserves cover only in new saves, including after replay · %s', current => {
  const { coverDuration, ...older } = FIGHT_RULES;
  const plan: FightPlan = {
    ...older, ...(current && { coverDuration }), scene: 'metro', time: 'night', seed: 1, challenge: 'normal',
    party: [{ build: { ...PREMADES.find(b => b.id === 'ilyrene')!, level: 5 }, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 11, y: 8 } }],
  };
  const t = new Timeline(plan, [{ action: 'take-cover' }, { action: 'cast:frostbite:0', target: { creatures: ['foe-0'] } }]);
  const save = t.save();
  expect(playable(save)).toBe(true);
  expect(playable({ ...save, plan: { ...plan, coverDuration: 1 } } as unknown as typeof save)).toBe(false);
  const copy = Timeline.resume(structuredClone(save));
  for (const line of [t, copy]) {
    while ('event' in line.step) line.proceed();
    expect(line.heroes[0]!.turn.actions).toBe(0);
    expect(line.canAnswer({ action: 'leave-cover' })).toBe(current);
    line.answer({ action: 'end' });
    while ('event' in line.step) line.proceed();
    const wizard = line.heroes[0]!;
    expect(wizard.hp === wizard.maxHp).toBe(current);
    expect(line.e.cover(line.e.get('foe-0'), wizard)).toBe(current ? 4 : 2);
  }
  expect(copy.save()).toEqual(t.save());
  expect(copy.mark).toBe(t.mark);
});
