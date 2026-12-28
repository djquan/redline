import { approachSite } from './approach';
import type { Action, Command } from './actions';
import { canAct, type Creature, isHero } from './creature';
import type { Encounter } from './encounter';
import { distance, footprint, key, type Pt, type Walk, reachable } from './grid';

export interface CableRoute {
  end: 'plug' | 'socket'; to: Pt; legs: Walk[]; cost: number;
  use?: 'take-cable' | 'plug-in';
}

export type CableSites = readonly [Pt, Pt];

/** Practice layouts use the shortest walk to either end of the room as a starting point.
 * Keep both sockets clear of bodies, including anyone due to arrive later. */
export function cableSites(e: Encounter): CableSites | undefined {
  const hero = e.creatures.find(isHero), enemy = e.creatures.find(c => c.side === 'foe');
  if (!hero || !enemy) return;
  const taken = new Set([...e.creatures, ...e.late.map(l => l.c)].flatMap(c => footprint(c.pos, c.size === 'large' ? 2 : 1).map(key)));
  const walks = reachable({ grid: e.grid, from: hero.pos, space: 1, budget: 2000, occupancy: () => 'free' });
  const clear = [...walks.values()].map(w => w.path.at(-1)!).filter(p => !taken.has(key(p)) && !e.grid.at(p)?.hazard);
  const near = (p: Pt) => (a: Pt, b: Pt) => distance(a, p) - distance(b, p);
  const start = clear.sort(near(hero.pos))[0];
  if (!start) return;
  const socket = clear.sort(near(enemy.pos)).find(p => distance(p, start) >= 25) ?? clear.at(-1);
  return socket && distance(socket, start) > 5 ? [start, socket] : undefined;
}

/** Passing a bulky reel around a corner needs at least one clear side. */
function close(e: Encounter, a: Pt, b: Pt) {
  return distance(a, b) <= 5 && e.grid.sees(a, b)
    && (a.x === b.x || a.y === b.y || e.grid.open({ x: a.x, y: b.y }) || e.grid.open({ x: b.x, y: a.y }));
}

/** The plug stays with its carrier through movement, including involuntary movement.
 * A downed hero drops it where they fell. Getting back up never retrieves it for free. */
export class Relay {
  private loose: Pt;
  holder?: Creature;
  connected = false;

  constructor(readonly source: Pt, readonly socket: Pt) { this.loose = source; }

  get plug(): Pt { return this.connected ? this.socket : this.holder?.pos ?? this.loose; }

  drop() {
    if (!this.holder) return;
    this.loose = { ...this.holder.pos };
    this.holder = undefined;
  }

  /** Find never takes the plug from a teammate. Passing it is an explicit choice under Gear. */
  route(e: Encounter, c: Creature): CableRoute | undefined {
    if (this.connected || (this.holder && this.holder !== c)) return;
    const site = this.holder ? this.socket : this.plug;
    const plan = approachSite(e, c, p => close(e, p, site) ? site : undefined, 1);
    if (!plan) return;
    const { to, legs, cost, ready } = plan;
    return { to, legs, cost, end: this.holder ? 'socket' : 'plug',
      ...(ready && { use: this.holder ? 'plug-in' : 'take-cable' }) };
  }

  action(e: Encounter, c: Creature): Action {
    const held = this.holder === c, at = held ? this.socket : this.plug;
    const near = close(e, c.pos, at);
    return {
      id: held ? 'plug-in' : 'take-cable', name: held ? 'Plug in' : 'Take cable',
      group: 'item', cost: 1, aim: { kind: 'none' },
      desc: held ? 'Connect the cable beside the blue socket to end the fight.'
        : 'Take the gold plug from the floor or a hero beside you. Carrying it costs 10 feet of Speed. Plug it in beside the blue socket to win.',
      blocked: this.connected ? 'Already connected' : !isHero(c) || !canAct(c) ? 'Heroes only' : near ? null
        : held ? 'Stand on or beside the blue socket' : this.holder ? 'Stand beside ' + this.holder.name : 'Stand on or beside the gold plug',
      run: () => this.use(e, c),
    };
  }

  private *use(e: Encounter, c: Creature): ReturnType<Action['run']> {
    const from = this.holder;
    if (from === c) {
      this.connected = true;
      this.holder = undefined;
      e.winner = 'party';
    } else this.holder = c;
    yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
    yield e.float(c, this.connected ? 'Connected' : 'Cable · −10 ft', 'good');
    yield e.log(this.connected ? c.name + ' connects the cable. The line is live.'
      : c.name + ' takes the cable' + (from ? ' from ' + from.name : '') + '. Speed reduced by 10 feet.', 'good');
  }
}

/** A relay runner takes over only when closer to the socket. Otherwise cover the carrier. */
export function runCable(e: Encounter, c: Creature, actions: Action[]): Command | undefined {
  const relay = e.relay;
  if (!relay || !isHero(c)) return;
  const { holder, socket, plug } = relay;
  const has = (id: string) => actions.some(a => a.id === id && !a.blocked);
  if (has('plug-in')) return { action: 'plug-in' };
  if (has('take-cable') && (!holder || distance(c.pos, socket) < distance(holder.pos, socket))) return { action: 'take-cable' };
  if ((holder && holder !== c) || !has('stride')) return;
  const to = holder ? socket : plug;
  const near = (p: Pt) => close(e, p, to);
  if (near(c.pos)) return;
  const moves = e.walks(c, e.speed(c));
  const route = (paths: typeof moves) => [...paths.values()].filter(w => near(w.path.at(-1)!)).sort((a, b) => a.cost - b.cost)[0];
  const path = route(moves) ?? route(e.walks(c, 600));
  const point = path?.path.slice(1).reverse().find(p => moves.has(key(p)));
  if (point) return { action: 'stride', target: { point } };
}
