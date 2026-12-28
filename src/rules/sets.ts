import type { Creature } from './creature';

export interface GearSet {
  name: string;
  pieces: string[];
  text: string;
  grant(c: Creature): void;
}

/** A keepsake counts just like an equipped find. The two pieces must belong to one person. */
export const SETS: GearSet[] = [
  {
    name: 'Night Watch', pieces: ['whistle', 'sneer', 'badge', 'lantern', 'blindspot', 'wraps', 'earpiece', 'last-match', 'mitt', 'kingfisher', 'alleycat'],
    text: '+1 Armor Class.', grant(c) { c.ac++; },
  },
  {
    name: 'Express Service', pieces: ['boots', 'dash', 'shoulder', 'coat', 'reins', 'back-stair-key', 'compass', 'skipper', 'green-laces', 'pilot', 'bandstand', 'boxcamera', 'bellows'],
    text: '+5 feet of Speed and +1 to Reflex saves.', grant(c) { c.speed += 5; c.saves.ref++; },
  },
  {
    name: 'House Call', pieces: ['vest', 'umbrella', 'kit', 'gloves', 'thermos', 'tiffin', 'front-key', 'mail-tube', 'quilt', 'fox-stitch', 'glasshouse', 'doorstop', 'rescue-lamp'],
    text: 'Each time you receive healing in a fight, recover 2 extra HP.', grant(c) { c.feats.add('house-call'); },
  },
  {
    name: 'Line Crew', pieces: ['spark', 'maul', 'punch', 'overhead', 'coil', 'radio', 'stormjar', 'pencil', 'planetarium'],
    text: 'Strikes deal 1 extra electricity damage.',
    grant(c) {
      for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) a.extra = [...(a.extra ?? []), { dice: '1', type: 'electricity' }];
    },
  },
  {
    name: 'Last Chance', pieces: ['deadman', 'scratcher', 'token', 'exits', 'transfer', 'minute', 'half-ticket', 'band', 'snail', 'theatre', 'fastclock'],
    text: 'Your first critical failure on a saving throw each fight becomes a failure.', grant(c) { c.feats.add('last-chance'); },
  },
];

export const setOf = (id: string) => SETS.find(s => s.pieces.includes(id));
export const activeSets = (ids: readonly string[]) => ids.length < 2 ? [] :
  SETS.filter(s => s.pieces.filter(id => ids.includes(id)).length >= 2);
