/** The last night at the Siding is fixed even as later acts gain levels. */
export const LAST_TRAIN_LEVEL = 4;
export const TOP_LEVEL = 10;

export const weaponDice = (level: number) => level >= 9 ? 3 : level >= 5 ? 2 : 1;
export const spellRank = (level: number) => Math.max(1, Math.ceil(level / 2));
