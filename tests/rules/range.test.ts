import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed, strikeBlocked, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { Encounter } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, foe, hero, LoadedDice } from './harness';

const thrown = 'strike:main:hatchet:thrown';

test.each([
  [5, 0], [10, 0], [15, -2], [20, -2], [25, -4], [30, -4],
  [35, -6], [40, -6], [45, -8], [50, -8], [55, -10], [60, -10],
])('a throw at %i feet takes %i before Hunt Prey and only the second band changes', (feet, penalty) => {
  const c = hero('grukka'), wolf = foe('wolf'), target = { creatures: [wolf.id] };
  const e = arena([[c, 1, 2], [wolf, 1 + feet / 5, 2]], new LoadedDice([d20(2)]));
  const action = actionsFor(e, c).find(a => a.id === thrown)!;
  expect(aimed(e, c, action, target)).toBe(true);
  expect(action.preview!(wolf).bonus).toBe(6 + penalty);
  act(e, c, 'hunt-prey', target);
  const adjusted = penalty === -2 ? 0 : penalty;
  expect(action.preview!(wolf).bonus).toBe(6 + adjusted);
  const { events } = act(e, c, thrown, target);
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('= ' + (8 + adjusted) + ' vs 15') }));
  expect(c.turn.actions).toBe(1);
});

test('only the ranger who marked this foe ignores range, even after changing targets', () => {
  const c = hero('grukka'), other = hero('grukka'), wolf = foe('wolf'), second = foe('wolf', 1);
  other.id = 'second-ranger';
  const e = arena([[c, 2, 3], [other, 2, 4], [wolf, 6, 3], [second, 6, 4]]);
  const preview = (ranger: typeof c, target: typeof wolf) => actionsFor(e, ranger).find(a => a.id === thrown)!.preview!(target);
  act(e, c, 'hunt-prey', { creatures: [wolf.id] });
  expect(preview(c, wolf).bonus).toBe(6);
  expect(preview(other, wolf).bonus).toBe(4);
  expect(preview(c, second).notes).toContain('20 ft · Hunt Prey would remove −2');
  act(e, c, 'hunt-prey', { creatures: [second.id] });
  expect(preview(c, wolf).bonus).toBe(4);
  expect(preview(c, second).notes).toContain('20 ft · Hunt Prey ignores −2');
});

test('the nearest square of a large target determines the band, including diagonal costs', () => {
  const c = hero('grukka'), giant = foe('skeletal-giant');
  const e = arena([[c, 7, 7], [giant, 3, 4]]);
  const axe = c.attacks.find(a => a.range)!;
  expect(e.gap(c, giant)).toBe(20);
  act(e, c, 'hunt-prey', { creatures: [giant.id] });
  expect(strikePreview(e, c, axe, giant).bonus).toBe(6);
  giant.pos.x--;
  expect(e.gap(c, giant)).toBe(25);
  expect(strikePreview(e, c, axe, giant).bonus).toBe(2);
});

test('Hunted Shot pays the third increment on both arrows, plus Flurry on the second', () => {
  const c = hero('grukka'), wolf = foe('wolf'), target = { creatures: [wolf.id] };
  c.feats.add('hunted-shot');
  const e = arena([[c, 1, 2], [wolf, 26, 2]], new LoadedDice([d20(11), d20(12)]), 30);
  act(e, c, 'swap');
  act(e, c, 'hunt-prey', target);
  const shot = actionsFor(e, c).find(a => a.id === 'hunted-shot')!;
  expect(shot.preview!(wolf)).toMatchObject({ bonus: 2, also: 'Then again at 25%' });
  const { events } = act(e, c, shot.id, target);
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 11 +6 (−4 range) = 13 vs 15' }));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 12 +6 (−4 range, −3 multiple attacks) = 11 vs 15' }));
  expect(wolf.hp).toBe(wolf.maxHp);
});

test('a distant throw does not replace a better approach for a melee attacker', () => {
  const c = foe('cultist'), heroTarget = hero('maren');
  const e = arena([[c, 1, 2], [heroTarget, 8, 2]]);
  const dagger = c.attacks.find(a => a.range)!;
  expect(strikeBlocked(e, c, dagger, heroTarget)).toBeNull();
  expect(strikePreview(e, c, dagger, heroTarget).bonus).toBe(dagger.bonus - 6);
  expect(decide(e, c).action).toBe('stride');
  c.turn.actions = 1;
  expect(decide(e, c).action).toBe('strike:' + dagger.id);
});

test.each(['acid-flask', 'alchemists-fire'])('%s uses 20-foot increments and cannot be wasted on an illegal target', id => {
  const c = hero('grukka'), wolf = foe('wolf'), target = { creatures: [wolf.id] };
  c.items[id] = 1;
  const e = arena([[c, 1, 2], [wolf, 9, 2]], new LoadedDice([d20(2)]), 28);
  const bomb = actionsFor(e, c).find(a => a.id === 'item:' + id)!;
  expect(bomb.preview!(wolf).bonus).toBe(c.bombBonus - 2);
  act(e, c, 'hunt-prey', target);
  expect(bomb.preview!(wolf).bonus).toBe(c.bombBonus);
  wolf.pos.x++;
  expect(bomb.preview!(wolf).bonus).toBe(c.bombBonus - 4);
  wolf.pos.x = 26;
  act(e, c, bomb.id, target);
  expect(c.items[id]).toBe(1);
  expect(c.turn.actions).toBe(2);
  wolf.pos.x--;
  e.grid.at({ x: 4, y: 2 })!.sight = true;
  expect(aimed(e, c, bomb, target)).toBe(false);
  e.grid.at({ x: 4, y: 2 })!.sight = false;
  expect(aimed(e, c, bomb, target)).toBe(true);
  expect(bomb.preview!(wolf).bonus).toBe(c.bombBonus - 10);
  const { events } = act(e, c, bomb.id, target);
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('−10 range') }));
  expect(c.items[id]).toBe(0);
  expect(wolf.hp).toBe(wolf.maxHp);
});

test('a flask respects pacification without invalidating a throw in an older recording', () => {
  const c = hero('grukka'), wolf = foe('wolf'), target = { creatures: [wolf.id] };
  c.items['acid-flask'] = 1;
  const e = arena([[c, 1, 2], [wolf, 9, 2]]);
  e.apply(c, { id: 'pacified', name: 'Pacified', source: wolf.id });
  const legal = (fight: Encounter) => aimed(fight, c, actionsFor(fight, c).find(a => a.id === 'item:acid-flask')!, target);
  expect(legal(e)).toBe(false);
  expect(legal(new Encounter(e.grid, e.creatures, e.rng, e.lighting, { rules: {} }))).toBe(true);
});

test('older recordings keep the shorter limits and their original third-increment bonus', () => {
  const c = hero('grukka'), wolf = foe('wolf');
  c.items['acid-flask'] = 1;
  const base = arena([[c, 1, 2], [wolf, 6, 2]], undefined, 60);
  const e = new Encounter(base.grid, base.creatures, base.rng, base.lighting, { rules: {} });
  const target = { creatures: [wolf.id] }, bow = c.altAttacks![0]!;
  expect(aimed(e, c, actionsFor(e, c).find(a => a.id === thrown)!, target)).toBe(false);
  wolf.pos.x = 10;
  expect(aimed(e, c, actionsFor(e, c).find(a => a.id === 'item:acid-flask')!, target)).toBe(false);
  act(e, c, 'hunt-prey', target);
  wolf.pos.x = 26;
  expect(strikePreview(e, c, bow, wolf).bonus).toBe(bow.bonus - 2);
  wolf.pos.x = 50;
  expect(strikeBlocked(e, c, bow, wolf)).toBe('Out of range');
});

test.each([true, false])('a saved mark restores the same legal throws and dice · six increments %s', modern => {
  const { rangeIncrements, ...older } = FIGHT_RULES;
  const target = { creatures: ['foe-0'] };
  const t = new Timeline({
    ...older, ...(modern && { rangeIncrements }), seed: 1, scene: 'metro', time: 'night', challenge: 'normal',
    party: [{ build: PREMADES.find(b => b.id === 'grukka')!, at: { x: 9, y: 5 } }],
    foes: [{ id: 'wolf', at: { x: 9, y: 10 } }],
  }, [{ action: 'hunt-prey', target }]);
  const shot = { action: thrown, target };
  expect(t.canAnswer(shot)).toBe(modern);
  if (modern) t.answer(shot);
  while ('event' in t.step) t.proceed();
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(resumed.canAnswer(shot)).toBe(modern);
  expect(resumed.save()).toEqual(t.save());
  expect(resumed.mark).toBe(t.mark);
  expect(resumed.e.get('grukka').turn.attacks).toBe(modern ? 1 : 0);
});
