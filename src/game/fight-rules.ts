import { ENCOUNTER_RULES } from '../rules/encounter';

/** Saved fights omit rules introduced after their first roll. */
export const FIGHT_RULES = { ...ENCOUNTER_RULES, zombieBite: true } as const;
export type FightRules = Partial<typeof FIGHT_RULES>;

export function validFightRules(plan: FightRules) {
  return (Object.keys(FIGHT_RULES) as (keyof FightRules)[]).every(k => plan[k] === undefined || plan[k] === FIGHT_RULES[k]);
}
