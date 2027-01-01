import { type Creature, alive, isUndead } from './creature';
import type { Encounter } from './encounter';
import { type Pt, key } from './grid';
import { spellRank } from './progression';

export type Channel = 'heal' | 'harm';
export const isChannel = (id?: string): id is Channel => id === 'heal' || id === 'harm';

export function channelPower(id: Channel, level: number, feats?: ReadonlySet<string>, scaled = true) {
  const rank = spellRank(level);
  const faces = feats?.has(id === 'heal' ? 'healing-hands' : 'harming-hands') ? 10 : 8;
  return { dice: `${rank}d${faces}`, bonus: 8 * (scaled ? rank : 1) };
}

export function channelEffect(id: Channel, target: Creature) {
  if (target.traits.includes('construct')) return null;
  const healsUndead = id === 'harm';
  return isUndead(target) === healsUndead ? 'heal' : 'damage';
}

export function channelBlocked(c: Creature, id: Channel, target: Creature) {
  const effect = channelEffect(id, target);
  if (!effect) return 'Constructs are neither living nor undead';
  if (effect === 'heal') {
    if (target.side !== c.side) return 'It would heal them';
    return target.hp === target.maxHp ? 'Unhurt' : null;
  }
  return target.side === c.side ? 'It would hurt a friend' : !alive(target) ? 'Already down' : null;
}

/** Everyone accepts healing. The caster stays out of their own damaging emanation. */
export function channelTargets(e: Encounter, c: Creature, id: Channel, cells: Pt[]) {
  const area = new Set(cells.map(key));
  return e.creatures.filter(x => {
    if (x.dead || !e.cells(x).some(p => area.has(key(p)))) return false;
    const effect = channelEffect(id, x);
    return effect === 'heal' ? x.hp < x.maxHp : effect === 'damage' && x !== c && alive(x);
  });
}
