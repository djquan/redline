import type { Encounter } from './encounter';
import { type Creature, canAct, isHero } from './creature';
import { type Grid, type Pt, type Walk, distance, footprint, key, reachable, same } from './grid';

export interface Signal { at: Pt; lit: boolean }

/** Put the two lamps astride the route into the opposition, on floor the party can actually reach. */
export function signalSites(grid: Grid, people: Creature[]): Signal[] {
  const start = people.find(isHero)?.pos, end = people.find(c => c.side === 'foe')?.pos;
  if (!start || !end) return [];
  const taken = new Set(people.flatMap(c => footprint(c.pos, c.size === 'large' ? 2 : 1).map(key)));
  const walks = reachable({ grid, from: start, space: 1, budget: 2000, occupancy: () => 'free' });
  const candidates = [...walks.values()].map(w => w.path.at(-1)!).filter(p =>
    !taken.has(key(p)) && !grid.at(p)?.hazard && distance(start, p) >= 15);
  const dx = end.x - start.x, dy = end.y - start.y, span = Math.max(1, Math.hypot(dx, dy));
  const pick = (progress: number, side: number, avoid?: Pt) => {
    const x = start.x + progress * dx + side * dy / span;
    const y = start.y + progress * dy - side * dx / span;
    const score = (p: Pt) => Math.hypot(p.x - x, p.y - y) + (avoid ? Math.max(0, 25 - distance(p, avoid)) * 5 : 0);
    return candidates.reduce<Pt | undefined>((best, p) => !best || score(p) < score(best) ? p : best, undefined);
  };
  const first = pick(0.45, 3), second = pick(0.8, -3, first);
  if (!first || !second || first === second) return [];
  return [{ at: first, lit: false }, { at: second, lit: false }];
}

/** An open patch of floor halfway between the two sides. Never consumes a combat roll. */
export function winchSites(grid: Grid, people: Creature[]): Pt[] {
  const start = people.find(isHero)?.pos, end = people.find(c => c.side === 'foe')?.pos;
  if (!start || !end) return [];
  const walks = reachable({ grid, from: start, space: 1, budget: 2000, occupancy: () => 'free' });
  const taken = new Set(people.flatMap(c => footprint(c.pos, c.size === 'large' ? 2 : 1).map(key)));
  const free = (p: Pt) => walks.has(key(p)) && !taken.has(key(p)) && !grid.at(p)?.hazard;
  const score = (p: Pt) => Math.hypot(2 * p.x + 1 - start.x - end.x, 2 * p.y + 1 - start.y - end.y);
  const options = [...walks.values()].map(w => w.path.at(-1)!).filter(free).sort((a, b) => score(a) - score(b));
  const patch = options.find(at => footprint(at, 2).every(free));
  return patch ? footprint(patch, 2) : options.slice(0, 1);
}

/** A player's whole proposal for this turn. Never queues free movement on a later turn. */
export interface SignalRoute {
  signal: Signal;
  to: Pt;
  legs: Walk[];
  light: boolean;
  cost: number;
}

/** Aim for the nearest square from which the switch actually works, including
 * reaching across a friendly body. A long run stops at the last legal landing. */
export function signalRoute(e: Encounter, c: Creature, target?: Pt): SignalRoute | undefined {
  if (!isHero(c) || !canAct(c) || c.turn.actions < 1 || !e.signals.length || e.signaled) return;
  if (e.tickets && !e.tickets.ready(e)) return;
  const wants = (s: Signal) => !s.lit && (!target || same(s.at, target));
  if (!e.signals.some(wants)) return;
  const near = e.nearbySignal(c.pos);
  if (near && wants(near)) return { signal: near, to: c.pos, legs: [], light: true, cost: 1 };
  const speed = e.speed(c), budget = speed * c.turn.actions;
  const paths = e.walks(c, 2000);
  const options: { walk: Walk; signal: Signal; danger: number }[] = [];
  for (const walk of paths.values()) {
    const end = walk.path.at(-1)!;
    const signal = e.nearbySignal(end);
    if (!signal || !wants(signal)) continue;
    const danger = Number(e.slippery(walk.path) || walk.path.some(p => e.burning(c, p)));
    options.push({ walk, signal, danger });
  }
  options.sort((a, b) => a.danger - b.danger || a.walk.cost - b.walk.cost);
  const best = options[0];
  if (!best) return;
  const { signal, walk } = best;
  const within = walk.cost <= budget ? paths : e.walks(c, budget);
  for (let i = walk.path.length - 1; i > 0; i--) {
    const to = walk.path[i]!;
    if (!within.has(key(to))) continue;
    const legs = e.journey(c, to, c.turn.actions);
    if (!legs) continue;
    const light = legs.length < c.turn.actions && e.nearbySignal(to) === signal;
    return { signal, to, legs, light, cost: legs.length + Number(light) };
  }
}
