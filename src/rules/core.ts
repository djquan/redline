export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Ability = (typeof ABILITIES)[number];
export const ABILITY_NAMES: Record<Ability, string> = {
  str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};

export const SKILLS = {
  acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha', intimidation: 'cha', medicine: 'wis',
  nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis', society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
} as const satisfies Record<string, Ability>;
export type Skill = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as Skill[];
/** What each skill is good for in this game. */
export const SKILL_USES: Record<Skill, string> = {
  acrobatics: 'Tumble past foes, slip out of a grab, and squeeze under trains.', arcana: 'Read and finish magic on the train.', athletics: 'Trip, Shove, Grapple, and take doors off.', crafting: 'Mend things on the train.',
  deception: 'Feint in a fight, and bluff in the story and on the train.', diplomacy: 'Talk people round in the story and on the train.', intimidation: 'Frighten foes, and lean on people in the story.', medicine: 'Battle Medicine, and tending people between fights.',
  nature: 'Comes up in the story and on the train.', occultism: 'Comes up in the story and on the train.', performance: 'Keeps a maestro’s song going, and wins over an audience.', religion: 'Comes up in the story and on the train.',
  society: 'Comes up in the story and on the train.', stealth: 'Hide behind cover, then strike.', survival: 'Follow a trail on the train.', thievery: 'Locks and card games on the train.',
};

export type Save = 'fort' | 'ref' | 'will';
export const SAVE_NAMES: Record<Save, string> = { fort: 'Fortitude', ref: 'Reflex', will: 'Will' };

export type DamageType =
  | 'bludgeoning' | 'piercing' | 'slashing' | 'fire' | 'cold' | 'electricity' | 'acid' | 'sonic' | 'force' | 'mental' | 'poison'
  | 'spirit' | 'vitality' | 'void' | 'bleed';
export const PHYSICAL: readonly DamageType[] = ['bludgeoning', 'piercing', 'slashing'];

export type Rank = 0 | 1 | 2;
export const proficiency = (rank: Rank, level: number) => (rank === 0 ? 0 : level + rank * 2);

export interface Rng { next(): number }

export class SeededRng implements Rng {
  constructor(private state: number) {}
  /** Two generators with the same mark roll the same numbers from here on. */
  get mark() { return this.state; }
  next() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export const rollDie = (rng: Rng, faces: number) => 1 + Math.floor(rng.next() * faces);
export const flatChance = (dc: number) => dc ? (21 - dc) / 20 : 1;

export interface Dice { count: number; faces: number; bonus: number }

export function parseDice(formula: string): Dice {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(formula);
  if (m) return { count: +m[1]!, faces: +m[2]!, bonus: +(m[3] ?? 0) };
  const flat = Number(formula);
  if (!Number.isInteger(flat)) throw new Error(`Bad dice formula: ${formula}`);
  return { count: 0, faces: 0, bonus: flat };
}

/** The same dice with more of them, or with more added on. */
export function boosted(formula: string, by: { dice?: number; flat?: number }): string {
  const d = parseDice(formula), count = d.count + (by.dice ?? 0), bonus = d.bonus + (by.flat ?? 0);
  return count ? `${count}d${d.faces}${bonus > 0 ? '+' : ''}${bonus || ''}` : String(bonus);
}

export const averageDice = (d: Dice) => (d.count * (d.faces + 1)) / 2 + d.bonus;
export const averageOf = (formula: string) => averageDice(parseDice(formula));

export function rollParsed(rng: Rng, d: Dice): number {
  let total = d.bonus;
  for (let i = 0; i < d.count; i++) total += rollDie(rng, d.faces);
  return total;
}
export const rollDice = (rng: Rng, formula: string) => rollParsed(rng, parseDice(formula));

export type Degree = 0 | 1 | 2 | 3;
export const DEGREE_NAMES = ['critical failure', 'failure', 'success', 'critical success'] as const;
export const clampDegree = (n: number) => Math.max(0, Math.min(3, n)) as Degree;

export function degreeOf(die: number, total: number, dc: number): Degree {
  const base = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  return clampDegree(base + (die === 20 ? 1 : die === 1 ? -1 : 0));
}

export type BonusType = 'status' | 'circumstance' | 'item' | 'untyped';
export type Stat = 'attack' | 'damage' | 'ac' | 'dc' | Save | 'perception' | 'skill' | 'speed';
export interface Mod { stat: Stat | Stat[]; type: BonusType; value: number; label: string }

/** Same-type bonuses don't stack, same-type penalties don't stack, untyped always does. */
export function stack(mods: readonly Mod[]): { total: number; used: Mod[] } {
  const best = new Map<string, Mod>();
  const used: Mod[] = [];
  for (const m of mods) {
    if (m.value === 0) continue;
    if (m.type === 'untyped') { used.push(m); continue; }
    const key = `${m.type}${m.value > 0 ? '+' : '-'}`;
    const cur = best.get(key);
    if (!cur || Math.abs(m.value) > Math.abs(cur.value)) best.set(key, m);
  }
  used.push(...best.values());
  return { total: used.reduce((s, m) => s + m.value, 0), used };
}

export const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
