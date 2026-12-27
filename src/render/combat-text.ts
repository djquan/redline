import type { Pt } from '../rules/grid';
import type { Insets } from './stage';

const gap = 5;
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** Follow the target's column first. On the cover screen the log may
 * leave room only below the feet or just beside the group. */
function spaceFor(target: DOMRect, w: number, h: number, room: DOMRect, occupied: DOMRect[]) {
  const center = target.x + target.width / 2;
  const above = target.top - h - gap, below = target.bottom + gap;
  const left = (x: number) => clamp(x, room.left, room.right - w);
  const top = (y: number) => clamp(y, room.top, room.bottom - h);
  let best = new DOMRect(left(center - w / 2), top(above), w, h);
  let leastOverlap = Infinity, cost = Infinity;
  const tryAt = (x: number, y: number) => {
    const dx = x + w / 2 - center;
    const score = 3 * dx ** 2 + Math.min((y - above) ** 2, (y - below) ** 2 + 32 ** 2);
    if (!leastOverlap && score >= cost) return;
    let overlap = 0;
    for (const other of occupied) {
      const across = Math.min(x + w, other.right + gap) - Math.max(x, other.left - gap);
      const down = Math.min(y + h, other.bottom + gap) - Math.max(y, other.top - gap);
      if (across > 0.01 && down > 0.01) overlap += across * down;
      if (overlap > leastOverlap) return;
    }
    if (overlap === leastOverlap && score >= cost) return;
    best = new DOMRect(x, y, w, h);
    leastOverlap = overlap;
    cost = score;
  };
  const column = (x: number) => {
    tryAt(x, top(above));
    if (!cost && !leastOverlap) return;
    tryAt(x, top(below));
    for (const other of occupied) {
      if (x >= other.right + gap || x + w <= other.left - gap) continue;
      tryAt(x, top(other.top - h - gap));
      tryAt(x, top(other.bottom + gap));
    }
  };
  column(best.x);
  // When a whole crowd is hit, look to the sides of the occupied
  // columns as well. Most single hits fit on the first try.
  if (leastOverlap) {
    for (const other of occupied) {
      column(left(other.left - w - gap));
      column(left(other.right + gap));
    }
  }
  return best;
}

/** The contents of a hit, save or heal expire independently. Keep one
 * measured stack per recipient so a gap can never be reused twice. */
export class CombatText {
  private readonly stacks = new Map<string, HTMLElement>();
  private readonly targets = new Map<string, DOMRect>();
  get active() { return this.stacks.size > 0; }

  show(overlay: HTMLElement, id: string, who: { name: string; side: string }, text: string, tone: string, life: number) {
    let group = this.stacks.get(id);
    if (!group) {
      group = document.createElement('div');
      group.className = 'combat-text ' + who.side;
      group.dataset.name = who.name;
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', who.name);
      if (this.stacks.size) {
        group.classList.add('shared');
        for (const other of this.stacks.values()) other.classList.add('shared');
      }
      group.style.visibility = 'hidden';
      overlay.append(group);
      this.stacks.set(id, group);
    }
    const el = document.createElement('span');
    el.className = 'float ' + tone;
    el.dataset.for = id;
    el.textContent = text;
    el.style.animationDuration = life + 'ms';
    group.append(el);
    setTimeout(() => {
      el.remove();
      if (!group.childElementCount && group === this.stacks.get(id)) this.remove(id);
    }, life);
  }

  remove(id: string) {
    this.stacks.get(id)?.remove();
    this.stacks.delete(id);
    this.targets.delete(id);
  }

  clear() {
    for (const group of this.stacks.values()) group.remove();
    this.stacks.clear();
    this.targets.clear();
  }

  mark(id: string, at: Pt, half: number, height: number) {
    this.targets.set(id, new DOMRect(at.x - half, at.y, half * 2, height));
  }

  place(bounds: DOMRect, inset: Insets, arrows: Pt[], ...labels: (HTMLElement | null | undefined)[]) {
    const bottom = bounds.height - Math.max(inset.covered ?? inset.bottom, inset.sill ?? 0);
    const room = new DOMRect(inset.left + gap, inset.top + gap, bounds.width - inset.left - inset.right - 2 * gap, bottom - inset.top - 2 * gap);
    const occupied = [...this.targets.values()];
    for (const label of labels) if (label?.offsetWidth) {
      const r = label.getBoundingClientRect();
      occupied.push(new DOMRect(r.left - bounds.left, r.top - bounds.top, r.width, r.height));
    }
    if (inset.log) occupied.push(new DOMRect(inset.log.left, inset.log.top, bounds.width - inset.log.left, inset.log.bottom - inset.log.top));
    for (const { x, y } of arrows) occupied.push(new DOMRect(x - 22, y - 22, 44, 44));
    const sizes = [...this.stacks].map(([id, group]) => ({ group, target: this.targets.get(id), w: group.offsetWidth, h: group.offsetHeight }));
    for (const { group, target, w, h } of sizes) {
      if (!target || target.right < room.left || target.left > room.right || target.bottom < room.top || target.top > room.bottom) {
        group.style.visibility = 'hidden';
        continue;
      }
      const box = spaceFor(target, w, h, room, occupied);
      occupied.push(box);
      group.style.visibility = 'visible';
      const side = box.bottom <= target.top ? 'above' : box.top >= target.bottom ? 'below' : box.x < target.x ? 'left' : 'right';
      if (group.dataset.side !== side) group.dataset.side = side;
      const anchor = side === 'above' ? box.bottom : box.top;
      group.style.transform = `translate(${Math.round(box.left + w / 2)}px, ${Math.round(anchor)}px)`;
    }
    this.targets.clear();
  }
}
