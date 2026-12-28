import type { Boon } from './boons';
import { type Creature, canAct, has } from './creature';
import type { Encounter, Flow } from './encounter';

interface Masterwork extends Boon {
  from: number;
  storyOnly: true;
}

function piece(from: number, id: string, name: string, text: string, suits: Boon['suits'], supply?: (c: Creature) => void): Masterwork {
  return { from, name, text, storyOnly: true, suits, fits: c => !has(c, id),
    grant(c) { c.feats.add(id); supply?.(c); } };
}

export const BLOOM = 8;
export const WATERING = `Pocket Greenhouse · Also heals the drinker and friends in sight within 10 feet of them for ${BLOOM} HP.`;

/** Campaign treasures have a level of arrival. They never change the deals in a seeded Ride. */
export const MASTERWORKS: Record<string, Masterwork> = {
  glasshouse: piece(5, 'glasshouse', 'Pocket Greenhouse',
    `One extra Minor Healing Potion. Your first healing drink each fight heals ${BLOOM} more HP and restores ${BLOOM} HP to friends the drinker sees within 10 feet.`,
    c => c.speed, c => { c.items['healing-potion'] = (c.items['healing-potion'] ?? 0) + 1; }),
  mitt: piece(5, 'mitt', 'Fielder’s Mitt',
    'Once a fight, catch the first enemy ranged Strike that hits you while conscious. Ignore its damage and effects, even on a critical hit.', c => -c.ac),
};

export function catchMissile(c: Creature, source: Creature) {
  return c.side !== source.side && canAct(c) && has(c, 'mitt') && !c.used.has('mitt');
}

export function* bloom(e: Encounter, user: Creature, drinker: Creature): Flow {
  user.used.add('glasshouse');
  yield e.log(`${user.name} waters the Pocket Greenhouse. The windows fly open.`, 'good');
  for (const friend of [drinker, ...e.allies(drinker)]) {
    if (friend.hp < friend.maxHp && e.gap(drinker, friend) <= 10 && e.sees(drinker, friend)) {
      yield* e.heal(friend, BLOOM, 'Pocket Greenhouse', user);
    }
  }
}
