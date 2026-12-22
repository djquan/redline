import type { Creature } from '../../src/rules/creature';
import { freshTurn } from '../../src/rules/creature';
import { type Rng, SeededRng } from '../../src/rules/core';
import { toCreature } from '../../src/rules/character';
import { type Command, runCommand } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { type Answer, type Ask, Encounter, type Flow, type GameEvent } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { spawnMonster } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';

/** Real dice with the numbers chosen up front. Each entry is [result, faces]. */
export class LoadedDice implements Rng {
  constructor(private rolls: [number, number][]) {}
  next() {
    const r = this.rolls.shift();
    if (!r) throw new Error('Ran out of loaded dice');
    return (r[0] - 1) / r[1] + 1e-9;
  }
  get left() { return this.rolls.length; }
}
export const d20 = (n: number): [number, number] => [n, 20];

export function drive<T>(flow: Flow<T>, answer: (ask: Ask) => Answer = () => true): { events: GameEvent[]; asks: Ask[]; result: T } {
  const events: GameEvent[] = [], asks: Ask[] = [];
  let step = flow.next();
  while (!step.done) {
    if ('event' in step.value) { events.push(step.value.event); step = flow.next(undefined); }
    else { asks.push(step.value.ask); step = flow.next(answer(step.value.ask)); }
  }
  return { events, asks, result: step.value };
}

export const hero = (id: string) => toCreature(PREMADES.find((p) => p.id === id)!);

export function arena(creatures: [Creature, number, number][], rng: Rng = new SeededRng(1), size = 20): Encounter {
  for (const [c, x, y] of creatures) { c.pos = { x, y }; c.turn = freshTurn(3); }
  const e = new Encounter(new Grid(size, size), creatures.map(([c]) => c), rng);
  e.round = 2;
  e.order = creatures.map(([c]) => c);
  e.active = creatures[0]![0];
  return e;
}
export const foe = (id: string, n = 0) => spawnMonster(id, n);
export const act = (e: Encounter, c: Creature, action: string, target?: Command['target'], answer?: (a: Ask) => Answer) => drive(runCommand(e, c, { action, ...(target ? { target } : {}) }), answer);
export const autoplay = (e: Encounter) => (ask: Ask): Answer => (ask.kind === 'turn' ? decide(e, e.get(ask.id)) : true);
