import type { DamageType } from './core';

export interface Pt { x: number; y: number }
export const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;
export const key = (p: Pt) => `${p.x},${p.y}`;
export const unkey = (k: string): Pt => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; };

export type Terrain = 'rubble' | 'undergrowth' | 'water' | 'ink';
/** Somewhere nobody walks but anybody can be pushed. A Reflex save against `dc` avoids it. */
export interface Hazard { name: string; dice: string; type: DamageType; dc: number; falls: string; /** Lies on the floor, so there's nothing to drop into. */ flat?: boolean }
export interface Cell { blocked: boolean; sight: boolean; cover: boolean; difficult?: Terrain; hazard?: Hazard }

/** A square is 5 feet. Bodies occupy `space` squares per side with `pos` at the low corner. */
export class Grid {
  readonly cells: Cell[];
  constructor(readonly w: number, readonly h: number) {
    this.cells = Array.from({ length: w * h }, () => ({ blocked: false, sight: false, cover: false }));
  }
  inside(p: Pt) { return p.x >= 0 && p.y >= 0 && p.x < this.w && p.y < this.h; }
  at(p: Pt): Cell | undefined { return this.inside(p) ? this.cells[p.y * this.w + p.x] : undefined; }
  open(p: Pt) { const c = this.at(p); return !!c && !c.blocked; }

  /** True when no wall stands between two square centers. */
  sees(a: Pt, b: Pt) { return !this.trace(a, b, (c) => c.sight); }
  /** True when a low obstacle between two squares would give cover. Obstacles hugging the shooter don't count. */
  coverBetween(a: Pt, b: Pt) { return this.trace(a, b, (c, p) => c.cover && distance(a, p) > 5); }

  trace(a: Pt, b: Pt, hit: (c: Cell, p: Pt) => boolean): boolean {
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
    let last = key(a);
    for (let i = 1; i < steps; i++) {
      const p = { x: Math.round(a.x + ((b.x - a.x) * i) / steps), y: Math.round(a.y + ((b.y - a.y) * i) / steps) };
      const k = key(p);
      if (k === last || same(p, a) || same(p, b)) continue;
      last = k;
      const c = this.at(p);
      if (c && hit(c, p)) return true;
    }
    return false;
  }
}

/** Every other diagonal costs 10 feet. */
export function distance(a: Pt, b: Pt): number {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  const diag = Math.min(dx, dy);
  return (Math.max(dx, dy) + Math.floor(diag / 2)) * 5;
}

export function footprint(pos: Pt, space: number): Pt[] {
  if (space === 1) return [pos];
  return [pos, { x: pos.x + 1, y: pos.y }, { x: pos.x, y: pos.y + 1 }, { x: pos.x + 1, y: pos.y + 1 }];
}

const DIRS: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const neighbors = (p: Pt) => DIRS.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }));

export interface Walk { cost: number; path: Pt[] }
export interface WalkRules {
  grid: Grid; from: Pt; space: number; budget: number;
  /** Can pass through a square, stop there, or neither. */
  occupancy(p: Pt): 'free' | 'pass' | 'block';
  ignore?: ReadonlySet<Terrain>;
  /** Ground worth going around when that costs nothing. */
  risky?: (from: Pt, to: Pt) => boolean;
  /** Diagonals already used this turn, so the 5-10-5 count carries across moves. */
  parity?: number;
}

/** Every square a body can reach, with the cheapest path to it. Keys are `key(pt)`. */
export function reachable(r: WalkRules): Map<string, Walk> {
  interface Node { p: Pt; parity: number; cost: number; risk: number; prev?: Node }
  /** Feet first, then risks, which never add up to a whole foot. */
  const weigh = (cost: number, risk: number) => cost + risk / 1000;
  const best = new Map<string, number>();
  const done = new Map<string, Node>();
  const buckets: Node[][] = [[{ p: r.from, parity: (r.parity ?? 0) % 2, cost: 0, risk: 0 }]];
  const fits = (p: Pt) => footprint(p, r.space).every((c) => r.grid.open(c));
  for (let b = 0; b < buckets.length; b++) {
    for (const node of buckets[b] ?? []) {
      const nodeKey = `${key(node.p)}|${node.parity}`;
      if ((best.get(nodeKey) ?? Infinity) < weigh(node.cost, node.risk)) continue;
      const k = key(node.p);
      const known = done.get(k);
      if (!known || weigh(node.cost, node.risk) < weigh(known.cost, known.risk)) done.set(k, node);
      for (const [dx, dy] of DIRS) {
        const p = { x: node.p.x + dx, y: node.p.y + dy };
        if (!fits(p)) continue;
        const diagonal = dx !== 0 && dy !== 0;
        if (diagonal && (!fits({ x: node.p.x + dx, y: node.p.y }) || !fits({ x: node.p.x, y: node.p.y + dy }))) continue;
        const occ = footprint(p, r.space).map((c) => r.occupancy(c));
        if (occ.includes('block')) continue;
        const terrain = footprint(p, r.space).some((c) => { const d = r.grid.at(c)?.difficult; return d && !r.ignore?.has(d); });
        const cost = node.cost + (diagonal && node.parity === 1 ? 10 : 5) + (terrain ? 5 : 0);
        if (cost > r.budget) continue;
        const parity = diagonal ? 1 - node.parity : node.parity;
        const pk = `${key(p)}|${parity}`;
        const risk = node.risk + (r.risky?.(node.p, p) ? 1 : 0);
        if (weigh(cost, risk) >= (best.get(pk) ?? Infinity)) continue;
        best.set(pk, weigh(cost, risk));
        (buckets[cost / 5] ??= []).push({ p, parity, cost, risk, prev: node });
      }
    }
  }
  const out = new Map<string, Walk>();
  for (const [k, node] of done) {
    if (node.cost > 0 && footprint(node.p, r.space).some((c) => r.occupancy(c) !== 'free')) continue;
    const path: Pt[] = [];
    for (let n: Node | undefined = node; n; n = n.prev) path.unshift(n.p);
    out.set(k, { cost: node.cost, path });
  }
  return out;
}

export function burst(center: Pt, radius: number): Pt[] {
  const n = Math.ceil(radius / 5);
  const out: Pt[] = [];
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
    const p = { x: center.x + x, y: center.y + y };
    if (radius === 5 ? Math.abs(x) + Math.abs(y) <= 2 && x >= 0 && x <= 1 && y >= 0 && y <= 1 : distance(center, p) <= radius) out.push(p);
  }
  return out;
}

/** A quarter-circle cone, snapped to eight directions. */
export function cone(from: Pt, toward: Pt, length: number): Pt[] {
  const angle = Math.atan2(toward.y - from.y, toward.x - from.x);
  const facing = (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
  const n = length / 5;
  const out: Pt[] = [];
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
    if (!x && !y) continue;
    const p = { x: from.x + x, y: from.y + y };
    if (distance(from, p) > length) continue;
    let off = Math.abs(Math.atan2(y, x) - facing) % (Math.PI * 2);
    if (off > Math.PI) off = Math.PI * 2 - off;
    if (off <= Math.PI / 4 + 1e-6) out.push(p);
  }
  return out;
}

/** Two bodies flank when the line between their centers crosses opposite sides or corners of the target. */
export function opposite(a: Pt, b: Pt, target: Pt, space: number): boolean {
  const half = space / 2;
  const cx = target.x + half, cy = target.y + half;
  const p = { x: a.x + 0.5 - cx, y: a.y + 0.5 - cy }, q = { x: b.x + 0.5 - cx, y: b.y + 0.5 - cy };
  const dx = q.x - p.x, dy = q.y - p.y;
  let t0 = 0, t1 = 1;
  for (const [d, s] of [[dx, p.x], [dy, p.y]] as const) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(s) > half + 1e-9) return false; continue; }
    const lo = Math.min((-half - s) / d, (half - s) / d), hi = Math.max((-half - s) / d, (half - s) / d);
    t0 = Math.max(t0, lo); t1 = Math.min(t1, hi);
  }
  if (t0 > t1 + 1e-9) return false;
  const enter = { x: p.x + dx * t0, y: p.y + dy * t0 }, exit = { x: p.x + dx * t1, y: p.y + dy * t1 };
  const edge = (v: number) => (Math.abs(Math.abs(v) - half) < 1e-6 ? Math.sign(v) : 0);
  return (edge(enter.x) !== 0 && edge(enter.x) === -edge(exit.x)) || (edge(enter.y) !== 0 && edge(enter.y) === -edge(exit.y));
}
