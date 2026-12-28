import { approachSite } from './approach';
import type { Encounter } from './encounter';
import { type Creature, isHero } from './creature';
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
  if (!e.signals.length || e.signaled) return;
  if (e.tickets && !e.tickets.ready(e)) return;
  const wants = (s: Signal) => !s.lit && (!target || same(s.at, target));
  if (!e.signals.some(wants)) return;
  const route = approachSite(e, c, p => {
    const signal = e.nearbySignal(p);
    return signal && wants(signal) ? signal : undefined;
  }, 1);
  if (route) return { to: route.to, legs: route.legs, signal: route.site, light: route.ready, cost: route.cost };
}

/** Standing on the winch costs no action. It pulls at round end, once for the whole team. */
export function winchRoute(e: Encounter, c: Creature) {
  if (!e.winch.length || e.operator || e.winner) return;
  return approachSite(e, c, p => e.winch.find(site => same(site, p)), 0);
}
