import type { Encounter } from './encounter';
import { type Pt, distance, key } from './grid';

export type Twist = 'dark' | 'wet' | 'oil' | 'live' | 'busker';
export const TWISTS: Record<Twist, { name: string; about: string }> = {
  dark: { name: 'Lights out', about: 'The lamps are dead. Without better than human eyes, one attack in five goes wide.' },
  wet: { name: 'Wet floor', about: 'Puddles. Reflex save or fall when you step onto one. Lightning runs through all of them.' },
  oil: { name: 'Spilled oil', about: 'Slick as ice until something sets fire to it. Then it burns for two rounds, with whoever is standing there.' },
  live: { name: 'Loose wires', about: 'Live cables on the floor. Shove somebody onto one for 2d6 electricity, and mind where you stand.' },
  busker: { name: 'Somebody’s busking', about: '+1 to hit and damage for everyone, both sides. It doesn’t add to an anthem or Bless.' },
};

const PUDDLES = 6, SLICK = 15, WIRES = 5;

/** Sets a twist up before anybody moves. The dark is handled by the lighting the encounter is given. */
export function twist(e: Encounter, kind: Twist, oilTrail?: Pt[]) {
  const coming = new Set(e.late.flatMap((x) => e.cells(x.c)).map(key));
  if (kind === 'busker') {
    const clear = (p: Pt) => [-1, 0, 1].every((dx) => [-1, 0, 1].every((dy) => { const q = { x: p.x + dx, y: p.y + dy }; return e.grid.open(q) && !e.occupant(q) && !coming.has(key(q)); }));
    const all = [...e.creatures, ...e.late.map((x) => x.c)], room = (p: Pt) => Math.min(...all.map((c) => distance(p, c.pos))), middle = { x: Math.round(all.reduce((t, c) => t + c.pos.x, 0) / all.length), y: Math.round(all.reduce((t, c) => t + c.pos.y, 0) / all.length) };
    const spots = Array.from({ length: e.grid.w * e.grid.h }, (_, i) => ({ x: i % e.grid.w, y: Math.floor(i / e.grid.w) })).filter((p) => clear(p) && room(p) >= 10).sort((a, b) => distance(a, middle) - distance(b, middle));
    if (spots[0]) { e.pitch = spots[0]; e.grid.at(spots[0])!.blocked = true; }
    for (const c of all) e.apply(c, { id: 'busker', name: 'A good tune', source: 'busker', good: true, mods: [{ stat: ['attack', 'damage'], type: 'status', value: 1, label: 'busker' }] });
  }
  if (kind === 'dark' || kind === 'busker') return;
  const centre = (side: 'party' | 'foe'): Pt => { const all = e.creatures.filter((c) => c.side === side); return { x: all.reduce((t, c) => t + c.pos.x, 0) / all.length, y: all.reduce((t, c) => t + c.pos.y, 0) / all.length }; };
  const a = centre('party'), b = centre('foe'), taken = new Set<string>();
  for (let i = 0, tries = 0; i < (kind === 'live' ? WIRES : PUDDLES) && tries < 80; tries++) {
    const along = 0.15 + e.rng.next() * 0.7, at = { x: Math.round(a.x + (b.x - a.x) * along + (e.rng.next() - 0.5) * 9), y: Math.round(a.y + (b.y - a.y) * along + (e.rng.next() - 0.5) * 9) };
    if (kind === 'live') {
      const around = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: at.x + dx, y: at.y + dy })));
      if (around.every((p) => e.grid.open(p) && !e.occupant(p) && !coming.has(key(p)))) { e.electrify(at); i++; }
      continue;
    }
    const cells = [at, { x: at.x + 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x + 1, y: at.y + 1 }];
    if (!cells.every((p) => e.grid.inside(p) && e.grid.open(p) && !e.grid.at(p)!.difficult && !e.occupant(p) && !taken.has(key(p)))) continue;
    for (const p of cells) taken.add(key(p));
    e.slicken(cells, SLICK, kind === 'oil' ? 'oil' : 'water'); i++;
  }
  if (kind === 'oil' && oilTrail) {
    const trail = oilTrail.filter(p => e.grid.open(p) && !taken.has(key(p)));
    if (trail.length) e.slicken(trail, SLICK, 'oil');
  }
}
