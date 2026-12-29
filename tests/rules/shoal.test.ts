import { expect, test } from 'vitest';
import { lessonFor } from '../../src/game/lessons';
import { lost, won } from '../../src/game/outcome';
import { storyVictory } from '../../src/game/story-fight';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, runCommand } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { newTale, World } from '../../src/story/world';
import { playTrial, trialPlan } from './balance';
import { act, drive, foe, hero } from './harness';
import { read } from './reader';

const channel = () => {
  const runner = hero('grukka'), guard = hero('pip'), first = foe('bell-ray'), last = foe('bell-ray', 1);
  runner.pos = { x: 3, y: 2 }; guard.pos = { x: 7, y: 4 };
  first.pos = { x: 4, y: 2 }; last.pos = { x: 8, y: 5 };
  const e = new Encounter(new Grid(10, 8), [runner, guard, first, last], new SeededRng(5), { dim: false, lamps: [] },
    { goal: { kind: 'signal', shoal: true, sites: [runner.pos, guard.pos] } });
  runner.turn.actions = guard.turn.actions = 3;
  return { e, runner, guard, first, last };
};

test('green lights open the channel, then a neighbour can free a ray without dealing damage', () => {
  const { e, runner, guard, first, last } = channel();
  expect(lessonFor(e, runner, ['signals'])).toBe('shoal');
  act(e, runner, 'light-signal');
  expect(actionsFor(e, runner).some(a => a.id === 'free-ray' && !a.blocked)).toBe(false);
  act(e, guard, 'light-signal');
  expect(e.signaled).toBe(true);
  expect(e.winner).toBeUndefined();
  expect(e.shoalLeft).toBe(2);
  expect(lost(e)).toContain('lamps were green');
  const release = (id: string) => act(e, runner, 'free-ray', { creatures: [id] });
  release(last.id);
  release(guard.id);
  expect(runner.turn.actions).toBe(2);
  expect(decide(e, runner)).toEqual({ action: 'free-ray', target: { creatures: [first.id] } });
  expect(release(first.id).events).toContainEqual({ t: 'fled', id: first.id });
  expect(first.hp).toBe(first.maxHp);
  expect(e.occupant(first.pos)).toBeUndefined();
  expect(e.shoalLeft).toBe(1);
  release(first.id);
  expect(runner.turn.actions).toBe(1);
  act(e, guard, 'free-ray', { creatures: [last.id] });
  expect(e.winner).toBe('party');
  expect(won(e)).toContain('Every bell');
});

test('the party can still fight its way through, but Fin hears the missing bell', () => {
  const { e, runner, first, last } = channel();
  drive(e.harm(first, [{ type: 'piercing', amount: first.hp }], runner));
  expect(e.shoalLeft).toBe(1);
  expect(e.winner).toBeUndefined();
  drive(e.harm(last, [{ type: 'piercing', amount: last.hp }], runner));
  expect(e.winner).toBe('party');
  expect(won(e)).toContain('bells that went quiet');
});

test('Fin leads one ray home at each round end even when the party just waits', () => {
  const { e, first, last } = channel();
  for (const ray of [first, last]) ray.attacks = [];
  for (const s of e.signals) s.lit = true;
  const { result, events } = drive(e.run(), () => ({ action: 'end' }));
  expect(result).toBe('party');
  expect(events.filter(x => x.t === 'round' || x.t === 'fled').map(x => x.t)).toEqual(['round', 'fled', 'round', 'fled']);
});

test('a late school stays in the fight until the last ray swims clear, even across reloads', async () => {
  const trip = await read(57, { fullCampaign: true, through: 'spillway-1',
    visit: ids => ids.find(id => id === 'inspect-blue'),
    lean: cs => cs.find(c => c.id === 'pipe-blue' || c.id === 'lights')?.id });
  const channel = trip.fights.find(f => f.foes[0]?.id === 'bell-ray')!;
  const fight = playTrial(trialPlan(channel, PREMADES.slice(0, 4), 5, 'normal'));
  expect(fight.win).toBe(true);
  expect(fight.rounds).toBeGreaterThanOrEqual(3);
  const t = Timeline.resume(JSON.parse(JSON.stringify(fight.timeline.save())));
  expect(t.answers).toEqual(fight.timeline.answers);
  expect(t.e.creatures.filter(c => c.side === 'foe' && c.hp && c.dead)).toHaveLength(4);
  const world = new World(newTale(PREMADES[0]!));
  const outcome = storyVictory(world, t, channel.chapter, 0);
  expect(outcome).toMatchObject({ defeated: 0, fallen: [], living: 0 });
});

test('ring ahead only brings the next waiting ray within reach, keeping its place at the end of initiative', () => {
  const { e, runner, guard, first, last } = channel();
  const third = foe('bell-ray', 2), fourth = foe('bell-ray', 3);
  e.late = [{ c: fourth, round: 3 }, { c: third, round: 2 }];
  e.order = [runner, guard, first, last];
  const ring = () => act(e, runner, 'call-ray');
  ring();
  expect(runner.turn.actions).toBe(3);
  act(e, runner, 'light-signal');
  act(e, guard, 'light-signal');
  ring();
  expect(runner.turn.actions).toBe(2);
  act(e, runner, 'free-ray', { creatures: [first.id] });
  act(e, guard, 'free-ray', { creatures: [last.id] });
  expect(e.shoalLeft).toBe(2);
  const around = e.grid.cells.filter((_, i) => Math.abs(i % 10 - 3) <= 1 && Math.abs(Math.floor(i / 10) - 2) <= 1);
  for (const cell of around) cell.blocked = true;
  e.grid.at(runner.pos)!.blocked = false;
  ring();
  expect(runner.turn.actions).toBe(1);
  expect(e.late).toHaveLength(2);
  e.grid.at(first.pos)!.blocked = false;
  const call = runCommand(e, runner, { action: 'call-ray' });
  expect(call.next().value).toMatchObject({ event: { t: 'pose' } });
  expect(e.shoalLeft).toBe(2);
  expect(drive(call).events).toContainEqual({ t: 'arrive', id: third.id });
  expect(runner.turn.actions).toBe(0);
  expect(e.inReach(runner, third, 5)).toBe(true);
  expect(e.occupant(first.pos)).toBe(third);
  expect(e.order.at(-1)).toBe(third);
  expect(e.shoalLeft).toBe(2);
  expect(e.late.map(x => x.c)).toEqual([fourth]);
  act(e, guard, 'call-ray');
  expect(guard.turn.actions).toBe(1);
  expect(e.late).toHaveLength(1);
});

test('an early ray gets a turn before Fin leads it out and never returns on its old schedule', () => {
  const { e, first, last } = channel();
  const early = foe('bell-ray', 2), later = foe('bell-ray', 3);
  for (const ray of [early, later]) ray.attacks = [];
  e.late = [{ c: early, round: 2 }, { c: later, round: 3 }];
  for (const s of e.signals) s.lit = true;
  drive(e.freeRay(first));
  drive(e.freeRay(last));
  let rang = false;
  const { events, result } = drive(e.run(), ask => {
    if (ask.kind !== 'turn') return false;
    if (rang) return { action: 'end' };
    rang = true;
    return { action: 'call-ray' };
  });
  expect(result).toBe('party');
  expect(events.filter(x => x.t === 'round' || ('id' in x && x.id === early.id && ['arrive', 'turn', 'fled'].includes(x.t)))
    .map(x => x.t)).toEqual(['round', 'arrive', 'turn', 'fled', 'round', 'round']);
});
