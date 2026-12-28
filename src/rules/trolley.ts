import type { Action } from './actions';
import { canAct, isHero, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';
import { distance, type Grid, key, type Pt, type Walk } from './grid';

export interface TrolleyRoute { to: Pt; legs: Walk[]; push: boolean; cost: number }

export const RAIL_START = { x: 10, y: 8 };
export const RAIL_END = RAIL_START.x + 6;
const PRICE = 2;

/** The car fills two squares and stops at three catches ten feet apart.
 * Reserve the running rail ahead, never the walkways on either side. */
export class Trolley {
  pushes = 0;
  private lastRound = -1;
  private readonly hands = new Set<string>();
  ready(e: Pick<Encounter, 'round'>) { return !this.arrived && this.lastRound !== e.round; }
  crewSize(e: Encounter) { return Math.min(3, e.creatures.filter(isHero).length); }
  shared(e: Encounter) { return this.arrived && this.hands.size === this.crewSize(e); }
  crewNote(e: Encounter, c: Creature) {
    const total = this.crewSize(e);
    if (total === 1) return 'One push per round';
    const crew = this.hands.size + '/' + total;
    return this.hands.size >= total ? 'Crew trained' : this.hands.has(c.id)
      ? 'Crew ' + crew + ' · Try another hero' : 'Crew ' + crew + ' · New hand';
  }

  /** Leave the brake free for a new hand who can reach it and push this round. */
  canHandOff(e: Encounter, c: Creature) {
    return this.ready(e) && this.hands.has(c.id) && this.hands.size < this.crewSize(e) &&
      e.order.slice(e.order.indexOf(c) + 1).some(next => isHero(next) && canAct(next) && !this.hands.has(next.id) &&
        (this.near(next.pos) || [...e.walks(next, e.speed(next)).values()].some(w => this.near(w.path.at(-1)!))));
  }

  constructor(private readonly grid: Grid, readonly start: Pt) {
    for (let x = start.x; x < start.x + 8; x++) {
      const tile = grid.at({ x, y: start.y });
      if (!tile || (x >= start.x + 2 && tile.blocked)) throw new Error('Obstructed trolley track');
      tile.blocked = true;
      tile.cover = x < start.x + 2;
    }
  }
  get at(): Pt { return { x: this.start.x + this.pushes * 2, y: this.start.y }; }
  get center(): Pt { return { x: this.at.x + 1, y: this.at.y + 0.5 }; }
  get arrived() { return this.pushes === 3; }
  get cells() { return [this.at, { x: this.at.x + 1, y: this.at.y }]; }

  near(p: Pt) { return this.cells.some(q => distance(p, q) <= 5 && this.grid.sees(p, q)); }

  action(e: Encounter, c: Creature): Action {
    return {
      id: 'push-trolley', name: 'Push trolley', group: 'item', cost: PRICE, aim: { kind: 'none' },
      desc: 'Move 10 feet. One push per round. Get Kavi across in three pushes. ' +
        (this.crewSize(e) > 1 ? this.crewNote(e, c) + '.' : ''),
      blocked: this.arrived ? 'Across' : !this.ready(e) ? 'Kavi resets the brake next round' : !this.near(c.pos) ? 'Stand beside the trolley' : null,
      run: () => this.push(e, c),
    };
  }

  private *push(e: Encounter, c: Creature): Flow {
    for (const p of this.cells) {
      const tile = this.grid.at(p)!;
      tile.blocked = tile.cover = false;
    }
    this.lastRound = e.round;
    this.hands.add(c.id);
    this.pushes++;
    for (const p of this.cells) this.grid.at(p)!.cover = true;
    if (this.arrived) e.winner = 'party';
    yield { event: { t: 'trolley', id: c.id } };
    yield e.float(c, this.arrived ? 'Across!' : 'Trolley · ' + this.pushes + '/3', 'good');
    const crew = this.crewSize(e);
    const progress = crew > 1 ? ' Brake crew ' + this.hands.size + '/' + crew + '.' : '';
    yield e.log(c.name + (this.arrived ? ' gets Kavi to the far roof!' : ' pushes the trolley to the next catch.') + progress, 'good');
  }

  route(e: Encounter, c: Creature): TrolleyRoute | undefined {
    if (!isHero(c) || !canAct(c) || !this.ready(e) || !c.turn.actions) return;
    if (this.near(c.pos)) return c.turn.actions >= PRICE ? { to: c.pos, legs: [], push: true, cost: PRICE } : undefined;
    const options = [...e.walks(c, 2000).values()].filter(w => this.near(w.path.at(-1)!));
    const best = options.sort((a, b) => a.cost - b.cost)[0];
    if (!best) return;
    const reach = e.walks(c, c.turn.actions * e.speed(c));
    for (let n = best.path.length - 1; n > 0; n--) {
      const to = best.path[n]!;
      if (!reach.has(key(to))) continue;
      const legs = e.journey(c, to, c.turn.actions);
      if (!legs) continue;
      const push = this.near(to) && legs.length + PRICE <= c.turn.actions;
      return { to, legs, push, cost: legs.length + (push ? PRICE : 0) };
    }
  }
}
