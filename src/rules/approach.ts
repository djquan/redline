import { canAct, isHero, type Creature } from './creature';
import type { Encounter } from './encounter';
import { key, type Pt, type Walk } from './grid';

/** A square from which the hero could use the object, and how far they can get this turn.
 * Check the landing again after splitting the walk. A friend can be crossed but not stood on. */
export function approachSite<T extends object>(
  e: Encounter, c: Creature, near: (p: Pt) => T | undefined, price: number, preferDry = true,
) {
  if (!isHero(c) || !canAct(c) || !c.turn.actions) return;
  const here = near(c.pos);
  if (here) return c.turn.actions >= price
    ? { site: here, to: c.pos, legs: [], ready: true, cost: price } : undefined;

  const paths = e.walks(c, 2000);
  let best: { walk: Walk; site: T; danger: boolean } | undefined;
  for (const walk of paths.values()) {
    const site = near(walk.path.at(-1)!);
    if (!site) continue;
    const danger = preferDry && (e.slippery(walk.path) || walk.path.some(p => e.burning(c, p)));
    if (!best || (best.danger && !danger) || (danger === best.danger && walk.cost < best.walk.cost)) best = { walk, site, danger };
  }
  if (!best) return;
  const { walk, site } = best;
  const budget = e.speed(c) * c.turn.actions;
  const within = walk.cost <= budget ? paths : e.walks(c, budget);
  for (let i = walk.path.length - 1; i > 0; i--) {
    const to = walk.path[i]!;
    if (!within.has(key(to))) continue;
    const legs = e.journey(c, to, c.turn.actions);
    if (!legs) continue;
    const ready = legs.length + price <= c.turn.actions && near(to) === site;
    return { site, to, legs, ready, cost: legs.length + (ready ? price : 0) };
  }
}
