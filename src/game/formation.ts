import type { Creature } from '../rules/creature';
import type { Pt } from '../rules/grid';
import { type Scene, spawnPoints } from '../world/scenes';

/** Names in marching order. The rider list still determines initiative ties, loot and recovery. */
export interface Formation { order: string[]; spacing: 'close' | 'spread' }

export function automatic(heroes: Creature[]) {
  const sturdy = (c: Creature) => c.maxHp + c.ac * 2;
  return [...heroes].sort((a, b) => sturdy(b) - sturdy(a)).map(c => c.id);
}

const gap = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const center = (points: Pt[]) => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

/** Pick from the party's actual marks. Pack around the center or fill the most isolated square next. */
export function positions(scene: Scene, plan: Formation): Pt[] {
  const marks = spawnPoints(scene, 'party'), ours = center(marks), theirs = center(spawnPoints(scene, 'foes'));
  const front = (a: Pt, b: Pt) => gap(a, theirs) - gap(b, theirs);
  const picked: Pt[] = [];
  while (picked.length < plan.order.length) {
    const score = (p: Pt) => {
      if (plan.spacing === 'close') return gap(p, ours);
      if (!picked.length) return gap(p, theirs);
      return -Math.min(...picked.map(q => gap(q, p)));
    };
    marks.sort((a, b) => score(a) - score(b) || front(a, b));
    picked.push(marks.shift()!);
  }
  return picked.sort(front);
}
