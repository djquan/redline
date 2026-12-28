import { read } from './reader';
import { playTrial, trialPlan } from './balance';
import { storyVictory } from '../../src/game/story-fight';
import { playable } from '../../src/game/saved';
import { expect, test } from 'vitest';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { act } from './harness';

const plan: FightPlan = {
  scene: 'roofs', time: 'dusk', seed: 2, goal: { kind: 'trolley', start: { x: 10, y: 8 } },
  party: ['maren', 'pip', 'grukka'].map((id, i) => ({
    build: { ...PREMADES.find(x => x.id === id)!, level: 6 }, at: { x: 10 + 2 * i, y: 7 },
  })),
  foes: [{ id: 'zombie-brute', at: { x: 20, y: 4 } }],
};

test('the iron trolley rolls between three sets of catches, carrying its cover and clearing the rail behind', () => {
  const t = new Timeline(plan);
  const e = t.e;
  const onTrack = (x: number) => ({ x, y: 8 });
  expect(e.grid.open(onTrack(14))).toBe(false);
  expect(e.grid.at(onTrack(14))!.cover).toBe(false);
  const [m, pip, grukka] = t.heroes;
  expect(actionsFor(e, grukka!).find(a => a.id === 'push-trolley')?.blocked).toContain('beside');
  expect(actionsFor(e, e.get('foe-0')).some(a => a.id === 'push-trolley')).toBe(false);
  for (const [i, c] of [m!, pip!, grukka!].entries()) {
    e.round = i + 1;
    c.turn.actions = 3;
    act(e, c, 'push-trolley');
    expect(c.turn.actions).toBe(1);
    expect(e.trolley?.pushes).toBe(i + 1);
    for (let x = 10; x <= 17; x++) {
      const left = 12 + 2 * i;
      expect(e.grid.open(onTrack(x))).toBe(x < left);
      expect(e.grid.at(onTrack(x))!.cover).toBe(x === left || x === left + 1);
    }
    expect(e.winner).toBe(i === 2 ? 'party' : undefined);
    if (i === 0) {
      pip!.turn.actions = 3;
      expect(actionsFor(e, pip!).find(a => a.id === 'push-trolley')?.blocked).toContain('next round');
      act(e, pip!, 'push-trolley');
      expect(e.trolley!.pushes).toBe(1);
    }
  }
  expect(e.trolley!.shared(e)).toBe(true);
});

test('a push can be replayed or rewound without leaving phantom cover', () => {
  const t = new Timeline(plan);
  while ('event' in t.step) t.proceed();
  expect(t.canAnswer({ action: 'push-trolley' })).toBe(true);
  t.answer({ action: 'push-trolley' });
  while ('event' in t.step) t.proceed();
  expect(t.canAnswer({ action: 'push-trolley' })).toBeFalsy();
  const restored = Timeline.resume(structuredClone(t.save()));
  expect(restored.e.trolley?.pushes).toBe(1);
  expect(restored.e.grid.open({ x: 10, y: 8 })).toBe(true);
  restored.replay(undefined, 0, true);
  expect(restored.e.trolley?.pushes).toBe(0);
  expect(restored.e.grid.at({ x: 10, y: 8 })!.cover).toBe(true);
  expect(restored.e.grid.at({ x: 12, y: 8 })!.cover).toBe(false);
});

test('a saved trolley needs clear track and the matching wagon', () => {
  const file = new Timeline(plan).save();
  expect(playable(file)).toBe(true);
  expect(playable({ ...file, plan: { ...plan, scene: 'metro' } })).toBe(false);
  expect(playable({ ...file, plan: { ...plan, goal: { kind: 'trolley', start: { x: 16, y: 8 } } } })).toBe(false);
  expect(playable({ ...file, plan: { ...plan, foes: [{ id: 'imp', at: { x: 15, y: 8 } }] } })).toBe(false);
});

test('a saved signal needs two working sites and at most one moving objective', () => {
  const file = new Timeline(plan).save();
  const sites = [{ x: 6, y: 7 }, { x: 12, y: 7 }] as const;
  const belt = { whistle: sites, waltz: sites };
  const valid = (goal: FightPlan['goal']) => playable({ ...file, plan: { ...plan, goal } });
  expect(valid({ kind: 'signal', sites, belt })).toBe(true);
  expect(valid({ kind: 'signal', sites, belt, shoal: true })).toBe(false);
  expect(valid({ kind: 'signal', sites, belt: { ...belt, waltz: [sites[0], { x: -1, y: 5 }] } })).toBe(false);
  expect(valid({ kind: 'signal', sites: [sites[0], sites[0]] })).toBe(false);
});

test('when a fresh hero can reach the brake, the crew shares the load and keeps the qualification through the vote', async () => {
  const priority = ['roofs', 'lights', 'vote', 'roof', 'paint'];
  const trip = await read(17, {
    fullCampaign: true, through: 'rescue', quit: 0.12,
    lean: (cs, w) => w.has('market-hearing') ? priority.find(id => cs.some(c => c.id === id)) : undefined,
    play: (f, w) => {
      if (f.goal?.kind !== 'trolley') return;
      const result = playTrial(trialPlan(f, w.party(), 1, 'easy'));
      expect(result.win).toBe(true);
      return storyVictory(w, result.timeline, f.chapter, 0);
    },
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['brake-crew', 'city-roof', 'four-brakes']));
});

test.each(['flower', 'wire', 'weight'])('after checking %s, even an interrupted trip starts the fight on the west brake', async place => {
  for (const quit of [0, 0.21]) {
    const trip = await read(17, { fullCampaign: true, through: 'shift-1', quit,
      visit: ids => ids.includes('weight') ? place : undefined,
      lean: (cs, w) => w.has('market-hearing') ? ['roofs', 'lights'].find(id => cs.some(c => c.id === id)) : undefined });
    expect(trip.problems).toEqual([]);
    const roof = trip.fights.find(f => f.goal?.kind === 'trolley');
    expect(roof?.gatherAt?.[0]).toEqual({ x: 9, y: 8 });
    expect(roof?.gatherAt?.every(p => p.x <= 9 && p.x >= 8 && p.y >= 7 && p.y <= 9)).toBe(true);
  }
});
