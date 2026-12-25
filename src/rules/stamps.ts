import type { Creature } from './creature';

interface Effect { name: string; text: string; grant(c: Creature): void }

/** The stamped benefit travels with the item, including when another hero equips it. */
export const STAMPS = {
  dawn: { name: 'First train', text: '+2 to initiative.', grant(c) { c.initiative += 2; } },
  porter: { name: 'Heavy luggage', text: '+3 maximum HP.', grant(c) { c.hp += 3; c.maxHp += 3; } },
  sprint: { name: 'Late transfer', text: '+5 feet of Speed.', grant(c) { c.speed += 5; } },
  aid: { name: 'First aid', text: 'Start each fight with an extra Minor Healing Potion.', grant(c) {
    c.items['healing-potion'] = (c.items['healing-potion'] ?? 0) + 1;
  } },
  cargo: { name: 'Flammable', text: 'Start each fight with an extra Alchemist’s Fire.', grant(c) {
    c.items['alchemists-fire'] = (c.items['alchemists-fire'] ?? 0) + 1;
  } },
  hush: { name: 'Quiet car', text: '+1 to Will saves and +1 to Stealth.', grant(c) { c.saves.will++; c.skills.stealth++; } },
} satisfies Record<string, Effect>;

export type Stamp = keyof typeof STAMPS;
export type Stamps = Record<string, Stamp>;
export const isStamp = (id: unknown): id is Stamp => typeof id === 'string' && Object.hasOwn(STAMPS, id);

export function validStamps(stamps: Stamps | undefined, ids: readonly string[]) {
  return stamps === undefined || (!!stamps && typeof stamps === 'object' && !Array.isArray(stamps)
    && Object.entries(stamps).every(([id, stamp]) => ids.includes(id) && isStamp(stamp)));
}

export function stampText(id: Stamp) {
  const stamp = STAMPS[id];
  return stamp.name + ' · ' + stamp.text;
}
