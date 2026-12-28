import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { condition, freshTurn } from '../../src/rules/creature';
import { Encounter } from '../../src/rules/encounter';
import { Grid, distance } from '../../src/rules/grid';
import { signalRoute } from '../../src/rules/signals';
import { storyItems } from '../../src/story/pack';
import { storyVictory } from '../../src/game/story-fight';
import { validEntry } from '../../src/game/saved';
import { read } from './reader';
import { playTrial, trialPlan } from './balance';
import { act, foe, hero } from './harness';

function depot() {
  const a = hero('maren'), b = hero('pip');
  const dogs = [0, 1, 2].map(i => foe('ticket-hound', i));
  const sites = [{ x: 2, y: 5 }, { x: 11, y: 7 }] as const;
  a.pos = sites[0]; b.pos = sites[1];
  a.turn = freshTurn(3); b.turn = freshTurn(3);
  for (const [i, dog] of dogs.entries()) dog.pos = { x: 3 + 3 * i, y: 5 };
  const e = new Encounter(new Grid(16, 12), [a, b, ...dogs], new SeededRng(77), undefined,
    { goal: { kind: 'signal', sites, fetch: true } });
  e.round = 1;
  return { e, a, b, clancy: dogs[0]!, chad: dogs[1]!, other: dogs[2]!, sites };
}

test('a single yellow ticket comes off the roll each round, even with a hero on each lamp', () => {
  const { e, a, b } = depot();
  act(e, a, 'light-signal');
  act(e, b, 'light-signal');
  expect(e.signaled).toBe(false);
  expect(signalRoute(e, b)).toBeUndefined();
  expect(b.turn.actions).toBe(3);
  expect(actionsFor(e, b).find(x => x.id === 'throw-ticket')?.blocked).toContain('next round');
  e.round++;
  act(e, b, 'light-signal');
  expect(e.winner).toBe('party');
});

test('a hound lets go to take a ticket, stamps it and leaves alive without a free swing', () => {
  const { e, a, b, clancy, other, sites } = depot();
  e.apply(a, { id: 'grabbed', source: clancy.id, name: 'Grabbed', condition: { id: 'grabbed', value: 1 } });
  const toss = (id: string) => act(e, a, 'throw-ticket', { creatures: [id] });
  toss(b.id);
  toss(other.id);
  expect(a.turn.actions).toBe(3);
  const { events } = toss(clancy.id);
  expect(events.map(event => event.t)).toContain('fled');
  expect(condition(a, 'grabbed')).toBe(0);
  expect(clancy.hp).toBe(clancy.maxHp);
  expect(e.occupant(clancy.pos)).toBeUndefined();
  expect(e.signals[0]?.lit).toBe(true);
  expect(e.winner).toBeUndefined();
  expect(a.turn.actions).toBe(2);
  e.round++;
  const result = act(e, b, 'throw-ticket', { creatures: [other.id] });
  expect(result.events.some(event => event.t === 'step')).toBe(true);
  expect(result.asks).toHaveLength(0);
  expect(distance(other.pos, sites[1])).toBeLessThanOrEqual(5);
  expect(e.winner).toBe('party');
  expect(e.tickets?.punches).toBe(2);
});

test('a hound with no clear route refuses a ticket and leaves both hand controls available', () => {
  const { e, a, b, chad } = depot();
  for (const p of e.grid.cells) p.blocked = true;
  for (const c of [a, b, chad]) e.grid.at(c.pos)!.blocked = false;
  const ticket = actionsFor(e, a).find(x => x.id === 'throw-ticket')!;
  expect(ticket?.aim.kind).toBe('creature');
  if (ticket.aim.kind === 'creature') expect(ticket.aim.why(chad)).toContain('route');
  act(e, a, ticket.id, { creatures: [chad.id] });
  expect(a.turn.actions).toBe(3);
  expect(e.tickets?.ready(e)).toBe(true);
});

test('a ticket carrier at the depot earns a favor at Mile Zero, including on chapter replay', async () => {
  const priorities = ['dog-race', 'reset', 'punch-order', 'salt-cabin'];
  const trip = await read(123, {
    fullCampaign: true, through: 'mile-zero', quit: 0.14,
    lean: (cs, w) => w.has('ada-ticket') ? priorities.find(id => cs.some(c => c.id === id)) : undefined,
    play: (f, w) => {
      if (f.scene !== 'depot') return;
      const result = playTrial(trialPlan(f, w.party(), 2, 'easy'));
      expect(result.win).toBe(true);
      const ride = storyVictory(w, result.timeline, f.chapter, 0);
      expect(ride.fetcher).toBeTruthy();
      expect(ride.defeated).toBe(result.timeline.e.creatures.filter(c => c.side === 'foe' && c.hp <= 0).length);
      return ride;
    },
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['hound-friend', 'hound-race', 'dog-post', 'mile-clear']));
  expect(storyItems(trip.tale).find(x => x.icon === 'paper-dot')?.name).toBe('Two paper dots');
  expect(trip.fights.some(f => f.chapter === 'mile-zero')).toBe(false);
  const entry = { k: 'fight' as const, falls: 1, living: 0, fallen: [] };
  expect(validEntry({ ...entry, fetcher: 'Clancy' })).toBe(true);
  expect(validEntry({ ...entry, fetcher: ' ' })).toBe(false);
  expect(validEntry({ ...entry, fetcher: 'Clancy', yielded: true })).toBe(false);
});
