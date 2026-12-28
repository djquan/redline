import type { Creature } from '../rules/creature';
import { type Grid, type Pt, type Walk, distance, footprint, key, reachable } from '../rules/grid';
import type { Look } from '../rules/look';
import type { Stage } from '../render/stage';

/** Something in the scene worth walking up to. */
export interface Hotspot {
  id: string;
  actor?: string;
  model?: string;
  label: string;
  at: Pt;
  /** Occupied squares. Tapping any one approaches from the edge. */
  footprint?: Pt[];
  /** Ordered places to stand together before talking, such as the public side of a counter. */
  gatherAt?: Pt[];
  purpose?: 'lead' | 'exit';
  height?: number;
  look?: Look;
  facing?: Pt;
  /** Still standing there, with nothing left to say. */
  done?: boolean;
}

type Walker = Pick<Creature, 'id' | 'pos'>;
type Bystander = Pick<Creature, 'pos'> & Partial<Pick<Creature, 'size'>>;

export function occupiedBy(c: Bystander) {
  return footprint(c.pos, c.size === 'large' ? 2 : 1);
}

/** Free movement outside a fight. The first hero leads and the rest keep up. */
export class Explore {
  private trip = 0;
  private steps = new Set<Promise<void>>();
  private markers = new Map<Hotspot, HTMLButtonElement>();
  private destination?: Hotspot;
  private blocked = new Set<string>();
  private preview: Map<string, Walk> | null = null;
  private over = false;
  private finish: (id: string | null) => void = () => {};

  constructor(private readonly stage: Stage, private readonly grid: Grid, private readonly party: Walker[], others: Bystander[] = []) {
    for (const p of others.flatMap(occupiedBy)) this.blocked.add(key(p));
  }

  /** Lets the player wander until they reach a hotspot. Resolves with its id, or null if they leave. */
  async roam(spots: Hotspot[]): Promise<string | null> {
    const { stage } = this;
    stage.clearMarkers();
    this.markers.clear();
    this.destination = undefined;
    this.preview = null;
    for (const s of spots) if (s.look) this.blocked.add(key(s.at));
    const occupied = spots.flatMap(s => s.footprint ?? []);
    if (occupied.length) {
      await this.clearPath(occupied);
      for (const p of occupied) this.blocked.add(key(p));
    }
    for (const s of spots) {
      if (s.look && !stage.units.has(s.id)) await stage.addFigure(s.id, s.look, s.at, s.facing ?? this.party[0]!.pos);
    }
    // Publish all destinations together, already positioned for the first tap.
    for (const s of spots) {
      if (s.done) continue;
      const el = stage.addMarker(s.label, s.at, s.height ?? (s.look ? 3 : 1.6), () => void this.go(s.at, s), s.model);
      if (s.purpose) {
        el.dataset.purpose = s.purpose;
        el.setAttribute('aria-description', s.purpose === 'exit' ? 'Continue to the next scene' : 'Current lead');
      }
      this.markers.set(s, el);
    }
    stage.markLeader(this.party);
    stage.showDestinations(this.party[0]!.id);
    const spotAt = (unit: string | null, cell: Pt | null) => spots.find(s => !s.done && (unit === (s.actor ?? s.id) || (cell && (key(cell) === key(s.at) || s.footprint?.some(p => key(p) === key(cell))))));
    stage.onHover = ({ cell, unit }) => {
      const spot = spotAt(unit, cell), to = spot?.at ?? cell;
      const w = to && this.routeTo(to, spot);
      stage.paint(w ? { path: w.path.slice(1, -1), hover: w.path.slice(-1) } : {});
    };
    stage.onClick = ({ cell, unit }) => {
      const spot = spotAt(unit, cell);
      if (spot) void this.go(spot.at, spot);
      else if (cell && !this.blocked.has(key(cell))) void this.go(cell);
    };
    const id = await new Promise<string | null>((r) => { this.finish = r; if (this.over) r(null); });
    this.trip++;
    stage.onClick = () => {}; stage.onHover = () => {}; stage.paint({}); stage.clearMarkers();
    await Promise.all(this.steps);
    return id;
  }
  leave() { this.over = true; this.finish(null); }

  private routes(c: Walker, movingTogether = false) {
    const friends = new Set(movingTogether ? [] : this.party.filter(x => x !== c).map(x => key(x.pos)));
    return reachable({ grid: this.grid, from: c.pos, space: 1, budget: 2000,
      occupancy: p => this.blocked.has(key(p)) ? 'block' : friends.has(key(p)) ? 'pass' : 'free' });
  }

  /** After a fight, step off a trapdoor before the stone cover moves. */
  async clearPath(cells: Pt[], except?: Walker) {
    const reserved = new Set(cells.map(key));
    for (const c of this.party) {
      if (c === except || !reserved.has(key(c.pos))) continue;
      const path = [...this.routes(c).values()].filter(w => !reserved.has(key(w.path.at(-1)!))).sort((a, b) => a.cost - b.cost)[0];
      if (path) await this.walk(c, path.path, this.trip, 0);
    }
  }

  /** All walkers leave together, so a companion can take a square another is vacating. */
  async regroup(marks: Pt[]) {
    this.stage.approach();
    await Promise.all(this.party.map((c, i) => {
      const to = marks[i];
      const route = to && this.routes(c, true).get(key(to));
      if (!route) throw new Error('Unreachable mark for ' + c.id);
      return this.walk(c, route.path, this.trip, 0.09 * i);
    }));
  }

  /** A scripted walk uses the same obstacles and pace as exploration. */
  async follow(through: Pt[], track = true) {
    const lead = this.party[0]!;
    // A visitor leaving after a battle can find a hero standing on the exit.
    if (!track) await this.clearPath(through, lead);
    for (const to of through) {
      const route = this.routes(lead).get(key(to));
      if (route) await this.walk(lead, route.path, this.trip, 0, track);
    }
  }

  /** The board is static between steps. Hover and click use the same legal destinations. */
  private routeTo(to: Pt, spot?: Hotspot): Walk | undefined {
    const walks = this.preview ??= this.routes(this.party[0]!);
    for (const place of spot?.gatherAt ?? []) {
      const walk = walks.get(key(place));
      if (walk) return walk;
    }
    const direct = walks.get(key(to));
    if (direct || !spot) return direct;
    let nearest: Walk | undefined;
    for (const w of walks.values()) {
      if ((!nearest || w.cost < nearest.cost) && (spot.footprint ?? [to]).some(p => distance(w.path.at(-1)!, p) <= 5)) nearest = w;
    }
    return nearest;
  }

  private async go(to: Pt, spot?: Hotspot) {
    const goal = this.routeTo(to, spot);
    if (!goal || (spot && spot === this.destination)) return;
    this.stage.approach();
    if (this.destination) this.markers.get(this.destination)?.removeAttribute('aria-current');
    this.destination = spot;
    if (spot) this.markers.get(spot)?.setAttribute('aria-current', 'location');
    const trip = ++this.trip, [lead, ...rest] = this.party as [Walker, ...Walker[]];
    this.stage.paint({});
    const taken = new Set([key(goal.path.at(-1)!)]);
    const arrivals = [this.walk(lead, goal.path, trip, 0)];
    for (const [i, c] of rest.entries()) {
      const routes = this.routes(c);
      const place = spot?.gatherAt?.find(p => !taken.has(key(p)) && routes.has(key(p)));
      const near = place ? routes.get(key(place)) : [...routes.values()].filter(w => {
        const p = w.path.at(-1)!, d = distance(p, goal.path.at(-1)!);
        return d >= 5 && d <= 15 && !taken.has(key(p));
      }).sort((a, b) => a.cost - b.cost)[0];
      if (near) {
        taken.add(key(near.path.at(-1)!));
        arrivals.push(this.walk(c, near.path, trip, 0.12 * (i + 1)));
      }
    }
    if (spot?.gatherAt) await Promise.all(arrivals);
    else await arrivals[0];
    if (trip !== this.trip) return;
    if (spot) this.finish(spot.id);
  }

  private async walk(c: Walker, path: Pt[], trip: number, delay: number, track = true) {
    const actor = this.stage.units.get(c.id)?.actor;
    if (!actor || path.length < 2) return;
    // A redirect starts from each hero’s next square. Finish that step before starting another.
    await Promise.all([...this.steps, this.stage.wait(delay)]);
    if (trip !== this.trip) return;
    actor.walk();
    for (const p of path.slice(1)) {
      c.pos = p;
      this.preview = null;
      const step = this.stage.glide(c.id, p, 0.2);
      this.steps.add(step);
      await step;
      this.steps.delete(step);
      if (trip !== this.trip) break;
      if (track && c === this.party[0]) {
        if (this.stage.reduced) this.stage.keepInView(c.id);
        else this.stage.lookAtUnit(c.id);
      }
    }
    actor.rest();
  }
}
