import { expect, test } from 'vitest';
import { lessonFor } from '../../src/game/lessons';
import { playable, validEntry } from '../../src/game/saved';
import { storyVictory } from '../../src/game/story-fight';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { encounterKey } from '../../src/story/journal';
import { newTale, World } from '../../src/story/world';
import { read } from './reader';

const original = { kind: 'hold', rounds: 4, guard: 'foe-0' } as const;
const plan: FightPlan = {
  scene: 'zero', time: 'night', seed: 1, challenge: 'easy', goal: original,
  party: PREMADES.slice(0, 2).map((build, i) => ({ build: { ...build, level: 9 }, at: { x: 4, y: 7 + i } })),
  foes: [{ id: 'ruffian-foe', guest: true, duty: 'Signing', name: 'Enoch Salt', hp: 110, at: { x: 6, y: 7 } },
    { id: 'red-kite', at: { x: 12, y: 7 } }, { id: 'ticket-hound', at: { x: 13, y: 9 } },
    { id: 'red-kite', round: 2, at: { x: 15, y: 3 } }],
};

test.each([2, 3] as const)('one bell stops only the machines already on the track for %i actions', stopBell => {
  const goal = { ...original, stopBell }, battle = new Timeline({ ...plan, goal });
  const step = () => { while ('event' in battle.step) battle.proceed(); };
  step();
  const cue = { action: 'signal-mila' }, active = battle.e.active!;
  expect(lessonFor(battle.e, active, [])).toBe('stop-bell');
  expect(battle.canAnswer(cue)).toBe(true);
  expect(decide(battle.e, active)).toEqual(cue);
  const before = active.turn.actions;
  battle.answer(cue);
  step();
  expect(active.turn.actions).toBe(before - 1);
  expect(battle.e.creatures.map(c => condition(c, 'stunned'))).toEqual([0, 0, 0, stopBell, stopBell]);
  expect(battle.e.late.map(({ c }) => condition(c, 'stunned'))).toEqual([0]);
  const snap = battle.save();
  expect(playable(snap)).toBe(true);
  const resumed = Timeline.resume(snap);
  expect(resumed.e.signaledMila).toBe(true);
  expect(resumed.canAnswer(cue)).toBe(false);
  for (const c of resumed.heroes) expect(actionsFor(resumed.e, c).find(a => a.id === cue.action)?.blocked).toBeTruthy();
  while (!('winner' in resumed.step)) {
    if ('event' in resumed.step) resumed.proceed();
    else {
      const ask = resumed.step.ask;
      resumed.answer(ask.kind === 'turn' ? decide(resumed.e, resumed.e.get(ask.id)) : true);
    }
  }
  const report = storyVictory(new World(newTale(PREMADES[0]!)), resumed, 'mile-zero', 0);
  expect(report.signaledMila).toBe(true);
  expect(validEntry({ k: 'fight', ...report })).toBe(true);
  expect(validEntry({ k: 'fight', ...report, yielded: true })).toBe(false);
  expect(playable({ ...snap, plan: { ...plan, goal, scene: 'depot' } })).toBe(false);
  expect(encounterKey(plan.foes, goal)).toBe(encounterKey(plan.foes, original));
});

test('an old fight keeps its original commands and has no signal', () => {
  const old = Timeline.resume(new Timeline(plan).save());
  expect(old.heroes.some(c => actionsFor(old.e, c).some(a => a.id === 'signal-mila'))).toBe(false);
});

test('Mila sees the first reply and can buy a whole turn for Salt', async () => {
  const trip = await read(123, { fullCampaign: true, through: 'mile-zero', quit: 0.15,
    lean: (cs, w) => w.has('ada-ticket') ? ['acknowledge', 'stand-guard', 'salt-class'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('answered-first');
  expect(trip.fights.find(f => f.chapter === 'mile-zero')?.goal).toEqual({ ...original, stopBell: 3 });
});
