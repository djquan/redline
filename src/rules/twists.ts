import type { Encounter } from './encounter';
import { type Pt, key } from './grid';

export type Twist = 'dark' | 'wet' | 'busker';
export const TWISTS: Record<Twist, { name: string; about: string }> = {
  dark: { name: 'Lights out', about: 'The lamps are dead. Without better than human eyes, one attack in five goes wide.' },
  wet: { name: 'Wet floor', about: 'Slick patches. Reflex save or fall when you step onto one.' },
  busker: { name: 'Somebody’s busking', about: '+1 to hit and damage for everyone, both sides.' },
};

const PUDDLES = 6, SLICK = 15;

/** Sets a twist up before anybody moves. The dark is handled by the lighting the encounter is given. */
export function twist(e: Encounter, kind: Twist) {
  if (kind === 'busker') for (const c of [...e.creatures, ...e.late.map((x) => x.c)]) e.apply(c, { id: 'busker', name: 'A good tune', source: 'busker', good: true, mods: [{ stat: ['attack', 'damage'], type: 'status', value: 1, label: 'busker' }] });
  if (kind !== 'wet') return;
  const centre = (side: 'party' | 'foe'): Pt => { const all = e.creatures.filter((c) => c.side === side); return { x: all.reduce((t, c) => t + c.pos.x, 0) / all.length, y: all.reduce((t, c) => t + c.pos.y, 0) / all.length }; };
  const a = centre('party'), b = centre('foe'), taken = new Set<string>();
  for (let i = 0, tries = 0; i < PUDDLES && tries < 80; tries++) {
    const along = 0.15 + e.rng.next() * 0.7, at = { x: Math.round(a.x + (b.x - a.x) * along + (e.rng.next() - 0.5) * 9), y: Math.round(a.y + (b.y - a.y) * along + (e.rng.next() - 0.5) * 9) };
    const cells = [at, { x: at.x + 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x + 1, y: at.y + 1 }];
    if (!cells.every((p) => e.grid.inside(p) && e.grid.open(p) && !e.grid.at(p)!.difficult && !e.occupant(p) && !taken.has(key(p)))) continue;
    for (const p of cells) taken.add(key(p));
    e.slicken(cells, SLICK); i++;
  }
}
