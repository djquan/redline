import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { PREMADES } from '../../src/rules/premades';
import { playTrial, trialPlan } from './balance';
import { read } from './reader';
import { actionsFor } from '../../src/rules/actions';
import { act, arena, drive, foe, hero } from './harness';

function diningRoom() {
  const pip = hero('pip'), clock = foe('grandfather'), spare = foe('grandfather', 1);
  const e = arena([[pip, 1, 1], [clock, 7, 1], [spare, 8, 1]]);
  e.winding.start(e);
  const fork = () => actionsFor(e, pip).find(a => a.id === 'jam-clock');
  return { e, pip, clock, spare, fork };
}

test('Grandfather winds back only damage taken this round, up to a fifth of his health', () => {
  const { e, clock } = diningRoom();
  clock.hp -= 18;
  drive(e.winding.rewind(e));
  expect(clock.hp).toBe(clock.maxHp - 18 + Math.ceil(clock.maxHp / 5));
  const scarred = clock.hp;
  e.winding.start(e);
  clock.hp -= 4;
  drive(e.winding.rewind(e));
  expect(clock.hp).toBe(scarred);
  e.winding.start(e);
  clock.hp = 0;
  clock.dead = true;
  drive(e.winding.rewind(e));
  expect(clock.hp).toBe(0);
});

test('the striped part of the clock shows only health still due back this round', () => {
  const { e, clock, spare, pip } = diningRoom();
  clock.hp -= 7;
  e.winding.start(e);
  expect(e.winding.pending(clock)).toBe(0);
  clock.hp -= 5;
  expect(e.winding.pending(clock)).toBe(5);
  clock.hp -= 12;
  expect(e.winding.pending(clock)).toBe(Math.ceil(clock.maxHp / 5));
  spare.hp = 0;
  expect(e.winding.pending(spare)).toBe(0);
  act(e, pip, 'jam-clock');
  expect(e.winding.pending(clock)).toBe(0);
  e.winding.start(e);
  clock.hp -= 14;
  for (const step of e.winding.rewind(e)) {
    if ('event' in step && step.event.t === 'healed') expect(e.winding.pending(clock)).toBe(0);
  }
});

test('one fork jams the nearest clock in sight for the whole round, even before the first hit', () => {
  const { e, pip, clock, spare, fork } = diningRoom();
  expect(fork()?.blocked).toBeNull();
  const shot = act(e, pip, 'jam-clock');
  expect(shot.events).toContainEqual({ t: 'fork', id: pip.id, clock: clock.id });
  expect(e.winding.jammed(clock)).toBe(true);
  expect(e.winding.jammed(spare)).toBe(false);
  expect(pip.turn.actions).toBe(2);
  expect(fork()?.blocked).toContain('30 feet');
  clock.hp -= 6;
  spare.hp -= 7;
  drive(e.winding.rewind(e));
  expect(clock.hp).toBe(clock.maxHp - 6);
  expect(spare.hp).toBe(spare.maxHp);
  e.winding.start(e);
  expect(e.winding.jammed(clock)).toBe(false);
  expect(fork()?.blocked).toBeNull();
  act(e, pip, 'jam-clock');
  pip.pos = { x: 2, y: 1 };
  act(e, pip, 'jam-clock');
  expect(fork()).toBeUndefined();
});

test('a full party can beat the clock, with the same result on replay', async () => {
  const trip = await read(83, { fullCampaign: true, through: 'spillway-1',
    visit: ids => ids.find(id => id === 'inspect-silver'),
    lean: cs => cs.find(c => c.id === 'pipe-silver' || c.id === 'wind-back')?.id });
  const room = trip.fights.find(f => f.foes[0]?.id === 'grandfather')!;
  const battle = playTrial(trialPlan(room, PREMADES.slice(0, 4), 5, 'normal'));
  expect(battle.win).toBe(true);
  expect(battle.timeline.answers).toContainEqual({ action: 'jam-clock' });
  const replay = Timeline.resume(JSON.parse(JSON.stringify(battle.timeline.save())));
  expect(replay.e.winner).toBe('party');
  expect(replay.e.creatures.map(c => c.hp)).toEqual(battle.timeline.e.creatures.map(c => c.hp));
});
