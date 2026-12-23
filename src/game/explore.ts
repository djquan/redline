import type { Creature } from '../rules/creature';
import { type Grid, type Pt, distance, key, reachable } from '../rules/grid';
import type { Look } from '../rules/look';
import type { Stage } from '../render/stage';

/** Something in the scene worth walking up to. */
export interface Hotspot { id: string; label: string; at: Pt; look?: Look; facing?: Pt; /** Still standing there, with nothing left to say. */ done?: boolean }

/** Free movement outside a fight. The first hero leads and the rest keep up. */
export class Explore {
  private trip = 0;
  private over = false;
  private finish: (id: string | null) => void = () => {};

  constructor(private readonly stage: Stage, private readonly grid: Grid, private readonly party: Creature[], private readonly others: Pick<Creature, 'pos'>[] = []) {}

  /** Lets the player wander until they reach a hotspot. Resolves with its id, or null if they leave. */
  async roam(spots: Hotspot[]): Promise<string | null> {
    const { stage } = this;
    stage.clearMarkers();
    for (const s of spots) {
      if (s.look && !stage.units.has(s.id)) await stage.addFigure(s.id, s.look, s.at, s.facing ?? this.party[0]!.pos);
      if (!s.done) stage.addMarker(s.label, s.at, s.look ? 3 : 1.6, () => void this.go(s.at, s));
    }
    for (const c of this.party) stage.hideRing(c.id);
    stage.showRing(this.party[0]!.id);
    stage.lookAtUnit(this.party[0]!.id);
    const blocked = new Set(spots.filter((s) => s.look).map((s) => key(s.at)));
    stage.onHover = (p) => { const w = p.cell && this.routes(this.party[0]!, blocked).get(key(p.cell)); stage.paint({ hover: w && p.cell ? [p.cell] : [] }); };
    stage.onClick = (p) => { const spot = spots.find((s) => !s.done && (p.unit === s.id || (p.cell && s.look && key(p.cell) === key(s.at)))); if (spot) void this.go(spot.at, spot); else if (p.cell && !blocked.has(key(p.cell))) void this.go(p.cell); };
    const id = await new Promise<string | null>((r) => { this.finish = r; if (this.over) r(null); });
    this.trip++;
    stage.onClick = () => {}; stage.onHover = () => {}; stage.paint({}); stage.clearMarkers();
    for (const c of this.party) stage.units.get(c.id)?.actor.rest();
    return id;
  }
  leave() { this.over = true; this.finish(null); }

  private routes(c: Creature, blocked: ReadonlySet<string> = new Set()) { return reachable({ grid: this.grid, from: c.pos, space: 1, budget: 2000, occupancy: (p) => (blocked.has(key(p)) || this.others.some((x) => key(x.pos) === key(p)) ? 'block' : this.party.some((x) => x !== c && key(x.pos) === key(p)) ? 'pass' : 'free') }); }

  private async go(to: Pt, spot?: Hotspot) {
    const trip = ++this.trip, [lead, ...rest] = this.party as [Creature, ...Creature[]];
    const walks = this.routes(lead, spot?.look ? new Set([key(spot.at)]) : undefined);
    const goal = [...walks.entries()].map(([k, w]) => ({ k, w, d: distance(w.path.at(-1)!, to) })).filter((x) => x.d <= (spot ? 5 : 0)).sort((a, b) => a.d - b.d || a.w.cost - b.w.cost)[0];
    if (!goal) return;
    const taken = new Set([goal.k]);
    const trips = [this.walk(lead, goal.w.path, trip, 0)];
    for (const [i, c] of rest.entries()) {
      const near = [...this.routes(c).values()].filter((w) => { const p = w.path.at(-1)!, d = distance(p, goal.w.path.at(-1)!); return d >= 5 && d <= 15 && !taken.has(key(p)); }).sort((a, b) => a.cost - b.cost)[0];
      if (near) { taken.add(key(near.path.at(-1)!)); trips.push(this.walk(c, near.path, trip, 0.12 * (i + 1))); }
    }
    await trips[0];
    if (trip !== this.trip) return;
    if (spot) this.finish(spot.id);
  }

  private async walk(c: Creature, path: Pt[], trip: number, delay: number) {
    const actor = this.stage.units.get(c.id)?.actor;
    if (!actor || path.length < 2) return;
    await this.stage.wait(delay);
    if (trip !== this.trip) return;
    actor.walk();
    for (const p of path.slice(1)) {
      if (trip !== this.trip) return;
      c.pos = p;
      await this.stage.glide(c.id, p, 0.2);
      if (c === this.party[0]) this.stage.lookAtUnit(c.id);
    }
    if (trip === this.trip) actor.rest();
  }
}
