import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { storyVictory } from '../../src/game/story-fight';
import { validEntry } from '../../src/game/saved';
import { World, newTale } from '../../src/story/world';
import { decide } from '../../src/rules/ai';
import { actionsFor } from '../../src/rules/actions';
import { toCreature, type Build } from '../../src/rules/character';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, foe, LoadedDice } from './harness';

const trained = (id: string, extra: Partial<Build> = {}) =>
  toCreature({ ...PREMADES.find(b => b.id === id)!, level: 5, ...extra });

function duel(extra: Partial<Build> = {}, hit = 12) {
  const c = trained('maren', extra), guard = foe('orc-veteran');
  guard.maxHp = guard.hp = 120;
  const e = arena([[c, 5, 5], [guard, 6, 5]], new LoadedDice([d20(hit), [3, 8], [3, 8], d20(5), [2, 6]]));
  const drive = () => actionsFor(e, c).find(a => a.id === 'drive-back');
  const use = () => act(e, c, 'drive-back', { creatures: [guard.id] });
  return { c, guard, e, drive, use };
}

test('Drive Back arrives with the fifth level, previews the push and spends one attack even on a miss', () => {
  expect(duel({ level: 4 }).drive()).toBeUndefined();
  const { c, guard, drive, use } = duel();
  expect(drive()?.destination?.(guard)).toEqual({ x: 8, y: 5 });
  expect(drive()?.preview?.(guard).also).toContain('10 feet');
  expect(guard.pos).toEqual({ x: 6, y: 5 });
  use();
  expect(c.turn).toMatchObject({ actions: 2, attacks: 1 });
  expect(guard.pos).toEqual({ x: 8, y: 5 });
  expect(condition(guard, 'prone')).toBe(0);
  expect(drive()?.blocked).toMatch(/Used/);
  const miss = duel({}, 1);
  miss.use();
  expect(miss.guard.hp).toBe(120);
  expect(miss.guard.pos.x).toBe(6);
  expect(miss.drive()?.blocked).toMatch(/Used/);
});

test('a wall trips the target, a drop uses its own save, and a braced target stands firm', () => {
  const wall = duel();
  wall.e.grid.at({ x: 8, y: 5 })!.blocked = true;
  expect(wall.drive()?.preview?.(wall.guard).also).toContain('prone');
  wall.use();
  expect(wall.guard.pos.x).toBe(7);
  expect(condition(wall.guard, 'prone')).toBe(1);
  const edge = duel();
  edge.e.grid.at({ x: 7, y: 5 })!.hazard = { name: 'the alley', dice: '1d6', type: 'bludgeoning', dc: 17, falls: 'falls' };
  expect(edge.drive()?.preview?.(edge.guard).also).toContain('the alley');
  expect(edge.use().events).toContainEqual(expect.objectContaining({ t: 'plunge', id: edge.guard.id }));
  const braced = duel();
  braced.guard.feats.add('doorstop');
  expect(braced.drive()?.preview?.(braced.guard).also).toContain('Braced');
  braced.use();
  expect(condition(braced.guard, 'prone')).toBe(0);
  expect(braced.guard.pos.x).toBe(6);
});

test('a ranged fighter can drive someone back with a loaded crossbow', () => {
  const { c, guard, drive, use } = duel({ hands: { main: 'crossbow' } });
  guard.pos.x = 10;
  expect(drive()?.provokes).toBe(true);
  const bolt = drive()!.attack!;
  c.loaded[bolt.id] = false;
  expect(drive()?.blocked).toMatch(/loaded/);
  c.loaded[bolt.id] = true;
  use();
  expect(guard.pos.x).toBe(12);
  expect(c.loaded[bolt.id]).toBe(false);
});

test('the fighter saves Drive Back for a collision rather than breaking contact for no gain', () => {
  const { c, guard, e } = duel();
  expect(decide(e, c).action).not.toBe('drive-back');
  e.grid.at({ x: 8, y: 5 })!.blocked = true;
  expect(decide(e, c)).toEqual({ action: 'drive-back', target: { creatures: [guard.id] } });
});

test('Light Fingers opens a foe to sneak attack and spends their reaction, once per rogue and per foe', () => {
  const pip = trained('pip'), friend = trained('pip', { id: 'wisp' }), guard = foe('orc-veteran'), far = foe('orc-veteran', 1);
  const e = arena([[pip, 5, 5], [guard, 6, 5], [friend, 6, 6], [far, 7, 5]], new LoadedDice([[3, 4]]));
  guard.reaction = true;
  const trick = (c = pip) => actionsFor(e, c).find(a => a.id === 'light-fingers');
  expect(trick(trained('pip', { level: 4 }))).toBeUndefined();
  expect(trick()?.cost).toBe(1);
  for (const x of [friend, far]) act(e, pip, 'light-fingers', { creatures: [x.id] });
  expect(pip.turn.actions).toBe(3);
  const pick = { action: 'light-fingers', target: { creatures: [guard.id] } };
  expect(decide(e, pip)).toEqual(pick);
  const result = act(e, pip, pick.action, pick.target);
  expect(result.events).toContainEqual({ t: 'lift', id: pip.id, target: guard.id, silver: 3 });
  expect(pip.turn).toMatchObject({ actions: 2, attacks: 0 });
  expect(guard.reaction).toBe(false);
  expect(guard.effects).toContainEqual(expect.objectContaining({ id: 'off-guard', expires: { who: pip.id, when: 'start', turns: 1 } }));
  expect(trick()?.blocked).toContain('Used');
  act(e, friend, pick.action, pick.target);
  expect(friend.turn.actions).toBe(3);
});

test('the same silver survives a reload mid-trick and pays out on a peaceful story victory only', () => {
  const build = { ...PREMADES.find(b => b.id === 'pip')!, level: 5 };
  const t = new Timeline({
    scene: 'metro', time: 'night', seed: 1, challenge: 'easy', goal: { kind: 'hold', rounds: 1 },
    party: [{ build, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', at: { x: 10, y: 6 } }],
  });
  const settle = (line: Timeline) => { while ('event' in line.step) line.proceed(); };
  settle(t);
  const move = { action: 'light-fingers', target: { creatures: ['foe-0'] } };
  expect(t.canAnswer(move)).toBe(true);
  t.answer(move);
  const copy = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, copy]) {
    settle(line);
    while ('ask' in line.step) {
      line.answer(line.step.ask.kind === 'turn' ? { action: 'end' } : false);
      settle(line);
    }
    expect(line.e.winner).toBe('party');
  }
  const w = new World(newTale(build)), start = w.tale.silver;
  const ride = storyVictory(w, t, null, 0);
  expect(storyVictory(w, copy, null, 0)).toEqual(ride);
  expect(ride.defeated).toBe(0);
  expect(ride.lifted).toBeGreaterThan(0);
  expect(ride.lifted).toBeLessThanOrEqual(4);
  const entry = { k: 'fight' as const, ...ride };
  expect(validEntry(entry)).toBe(true);
  for (const lifted of [-1, 0, 3.5, 17]) expect(validEntry({ ...entry, lifted })).toBe(false);
  expect(validEntry({ ...entry, yielded: true })).toBe(false);
  expect(storyVictory(w, t, null, 0, 'let-go').lifted).toBeUndefined();
  w.afterFight({ ...ride, yielded: true });
  expect(w.tale.silver).toBe(start);
  w.afterFight(ride);
  expect(w.tale.silver).toBe(start + ride.lifted!);
});

function hunter() {
  const g = trained('grukka'), prey = foe('orc-veteran'), far = foe('orc-veteran', 1);
  const e = arena([[g, 5, 5], [prey, 9, 6], [far, 12, 5]], new LoadedDice([d20(20)]));
  const mark = (x = prey) => act(e, g, 'hunt-prey', { creatures: [x.id] });
  const pull = (x = prey) => act(e, g, 'reel-in', { creatures: [x.id] });
  const rope = () => actionsFor(e, g).find(a => a.id === 'reel-in');
  return { g, prey, far, e, mark, pull, rope };
}

test('Reel In follows the marked quarry, stops beside the hunter and leaves them a chance to escape', () => {
  const { g, prey, far, e, mark, pull, rope } = hunter();
  expect(rope()?.blocked).toContain('Hunt Prey');
  pull();
  mark(far);
  pull(far);
  pull(prey);
  expect(g.turn.actions).toBe(2);
  mark();
  expect(rope()?.destination?.(prey)).toEqual({ x: 6, y: 5 });
  expect(rope()?.effect?.(prey)).toContain('15 feet');
  pull();
  expect(prey.pos).toEqual({ x: 6, y: 5 });
  expect(g.turn.attacks).toBe(0);
  expect(condition(prey, 'grabbed')).toBe(1);
  expect(prey.effects.find(x => x.id === 'grabbed')).toMatchObject({ source: g.id, note: String(g.classDc), expires: { when: 'start', who: g.id, turns: 1 } });
  expect(rope()?.blocked).toContain('Used');
  expect(actionsFor(e, prey).find(x => x.id === 'stride')?.blocked).toBeTruthy();
  act(e, prey, 'escape');
  expect(condition(prey, 'grabbed')).toBe(0);
});

test('a blocking friend shortens a pull and the ranger lets go to move', () => {
  const { g, prey, e, mark, pull, rope } = hunter();
  const friend = trained('maren');
  friend.pos = { x: 7, y: 5 };
  e.creatures.push(friend);
  mark();
  expect(rope()?.destination?.(prey)).toEqual({ x: 8, y: 5 });
  expect(decide(e, g)).toEqual({ action: 'reel-in', target: { creatures: [prey.id] } });
  pull();
  expect(prey.pos).toEqual({ x: 8, y: 5 });
  expect(condition(prey, 'grabbed')).toBe(1);
  act(e, g, 'step', { point: { x: 4, y: 5 } });
  expect(g.pos.x).toBe(4);
  expect(condition(prey, 'grabbed')).toBe(0);
});

test('a long pull stops at the right edge and pitches the victim straight into the pit', () => {
  const { e, prey, mark, pull, rope } = hunter();
  e.grid.at({ x: 7, y: 5 })!.hazard = { flat: true, name: 'the grinder', dice: '1d6', type: 'bludgeoning', dc: 21, falls: 'falls' };
  mark();
  expect(rope()?.effect?.(prey)).toContain('the grinder');
  const result = pull();
  expect(result.events).toContainEqual(expect.objectContaining({ t: 'plunge', to: { x: 7, y: 5 } }));
  expect(prey.pos).toEqual({ x: 8, y: 5 });
  expect(condition(prey, 'prone')).toBe(1);
});

test('Pile Driver previews and deals a separate impact only when the target collides', () => {
  const build = { level: 7, learned: ['pile-driver'] };
  const wall = duel(build, 7), open = duel(build, 7), missed = duel(build, 1);
  for (const d of [wall, missed]) d.e.grid.at({ x: 8, y: 5 })!.blocked = true;
  expect(wall.drive()?.preview?.(wall.guard).also).toContain('12 bludgeoning');
  expect(open.drive()?.preview?.(open.guard).also).not.toContain('12 bludgeoning');
  wall.use(); open.use(); missed.use();
  expect(wall.guard.hp).toBe(open.guard.hp - 12);
  expect(condition(wall.guard, 'prone')).toBe(1);
  expect(missed.guard.hp).toBe(120);
});

test('Stolen Second makes Light Fingers free and slows just the next enemy turn', () => {
  const p = trained('pip', { level: 7, learned: ['stolen-second'] }), guard = foe('orc-veteran');
  const e = arena([[p, 5, 5], [guard, 6, 5]]);
  p.turn.actions = 1;
  const pick = actionsFor(e, p).find(a => a.id === 'light-fingers')!;
  expect(pick.cost).toBe(0);
  expect(pick.effect?.(guard)).toContain('Slowed 1');
  expect(decide(e, p).action).toBe(pick.id);
  act(e, p, pick.id, { creatures: [guard.id] });
  expect(p.turn.actions).toBe(1);
  expect(guard.effects).toContainEqual(expect.objectContaining({ id: 'slowed', expires: { who: guard.id, when: 'end', turns: 1 } }));
  expect(actionsFor(e, p).find(a => a.id === pick.id)?.blocked).toMatch(/Used/);
});

test('Trip Line leaves the quarry prone even when the ranger releases the rope', () => {
  const { e, g, mark, rope, pull, prey } = hunter();
  g.feats.add('trip-line');
  mark();
  expect(rope()?.effect?.(prey)).toContain('prone');
  pull();
  expect(condition(prey, 'grabbed')).toBe(1);
  expect(condition(prey, 'prone')).toBe(1);
  act(e, g, 'step', { point: { x: 4, y: 5 } });
  expect(condition(prey, 'grabbed')).toBe(0);
  expect(condition(prey, 'prone')).toBe(1);
});
