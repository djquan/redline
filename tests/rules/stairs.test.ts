import { expect, test } from 'vitest';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { won } from '../../src/game/outcome';
import { encounterKey } from '../../src/story/journal';
import { stairPlan } from './last-car';

const strike = { action: 'strike:main:shortsword', target: { creatures: ['foe-1'] } }, wave = { action: 'all-clear' };

test('the all clear needs a break between waves and two actions, then wins without spawning the next commuter', () => {
  const fight = new Timeline(stairPlan);
  expect(fight.canAnswer(wave)).toBeFalsy();
  const gap = new Timeline(stairPlan, [strike]);
  expect(gap.e.active?.turn.actions).toBe(2);
  expect(gap.canAnswer(wave)).toBe(true);
  gap.e.active!.turn.actions = 1;
  expect(gap.canAnswer(wave)).toBeFalsy();
  const again = Timeline.resume(JSON.parse(JSON.stringify(gap.save())));
  expect(again.canAnswer(wave)).toBe(true);
  again.answer(wave);
  while ('event' in again.step) again.proceed();
  expect(again.step).toEqual({ winner: 'party' });
  expect(again.e.round).toBe(1);
  expect(again.e.creatures.some(c => c.id === 'foe-2')).toBe(false);
  expect(won(again.e)).toContain('Ray');
  expect(Timeline.resume(again.save()).e.winner).toBe('party');
});

test('only a last-car rescue has stairs and earlier saves keep both their initiative and their victories', () => {
  const old = { kind: 'hold', rounds: 4, guard: 'foe-0' } as const;
  const gap = new Timeline({ ...stairPlan, goal: old }, [strike]);
  expect(Timeline.resume(gap.save()).canAnswer(wave)).toBeFalsy();
  expect(encounterKey(stairPlan.foes, old)).toEqual(encounterKey(stairPlan.foes, stairPlan.goal));
  const save = new Timeline(stairPlan, [strike]).save();
  expect(playable(save)).toBe(true);
  expect(playable({ ...save, plan: { ...stairPlan, scene: 'ruin' } })).toBe(false);
  expect(playable({ ...save, plan: { ...stairPlan, goal: { ...old, guard: 'foe-1', stairs: true } } })).toBe(false);
  const waited = new Timeline(stairPlan, [strike, ...Array(6).fill({ action: 'end' })]);
  expect(waited.e.round).toBe(3);
  expect(waited.e.creatures.some(c => c.id === 'foe-2')).toBe(true);
  expect(waited.canAnswer(wave)).toBeFalsy();
});

test('Ray keeps the fire axe from the carriage door without changing the impact in old replays', () => {
  const ray = new Timeline(stairPlan).e.get('foe-0');
  expect(ray.attacks[0]).toMatchObject({ name: 'Axe haft', model: 'axe', type: 'bludgeoning', dice: '1d6+5' });
  expect(ray.about).toContain('passengers');
});
