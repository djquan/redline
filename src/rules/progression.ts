import { boosted } from './core';
import type { Creature } from './creature';

/** The last night at the Siding is fixed even as later acts gain levels. */
export const LAST_TRAIN_LEVEL = 4;
export const TOP_LEVEL = 10;

export const weaponDice = (level: number) => level >= 9 ? 3 : level >= 5 ? 2 : 1;
export const castingLevel = (c: Creature) => c.side === 'foe' ? Math.min(c.level, 4) : c.level;
export const spellRank = (level: number) => Math.max(1, Math.ceil(level / 2));

export function heightenedDice(level: number, dice: string, rank = 1) {
  const more = spellRank(level) - Math.max(1, rank);
  return more > 0 ? boosted(dice, { dice: more }) : dice;
}
