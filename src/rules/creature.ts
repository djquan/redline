import type { Ability, DamageType, Mod, Save, Skill } from './core';
import type { Aura } from './auras';
import type { Look } from './look';
import type { Pt } from './grid';
import type { Bomb } from './data/gear';
import type { OnHit } from './data/monsters';

export const GRAB_DC = 5;
export const GRAB_FAILURE = (GRAB_DC - 1) / 20;

export const CONDITIONS = {
  frightened: 'Status penalty to every check and DC. Drops by 1 at the end of each turn.',
  sickened: 'Penalty to checks and DCs. Can’t eat or drink. Gear → Retch to try to recover.',
  clumsy: 'Status penalty to Dexterity-based checks and DCs, including AC and Reflex.',
  enfeebled: 'Status penalty to Strength-based checks, damage and DCs.',
  'off-guard': '−2 circumstance penalty to AC.',
  prone: 'Off-guard and −2 to attack rolls. Stand to move normally.',
  grabbed: `Off-guard and can’t move. Manipulate actions need a DC ${GRAB_DC} flat check. Escape to get free.`,
  restrained: 'Off-guard. No movement, attacks or manipulate actions. Try Escape or a hands-free spell like Shield.',
  stunned: 'Loses that many actions.',
  slowed: 'Loses that many actions each turn.',
  fleeing: 'Must spend its turn running away.',
  blinded: 'Can’t see. Attacks need a DC 11 flat check, and it’s off-guard.',
  dazzled: 'Everything looks concealed. Attacks need a DC 5 flat check.',
  hidden: 'Enemies must pass a DC 11 flat check to target it, and are off-guard to it.',
  unconscious: 'Out cold. −4 AC and Reflex, off-guard, and can’t act.',
  dying: 'At dying 4, a hero dies.',
  wounded: 'Adds to dying the next time it drops.',
} as const;
export type Condition = keyof typeof CONDITIONS;

/** Lasts until the start or end of `who`'s turn, `turns` turns from now. No expiry means the whole encounter. */
export interface Expiry { when: 'start' | 'end'; who: string; turns: number }
export interface Effect { aura?: Aura; weapon?: Attack; rune?: number; observers?: string[]; rope?: true; momentum?: string; id: string; name: string; source: string; mods?: Mod[]; condition?: { id: Condition; value: number; dc?: number }; expires?: Expiry; note?: string; good?: boolean; /** What it does, for the player, when its numbers don't say. */ about?: string }

export interface Attack {
  id: string; name: string; bonus: number; dice: string; type: DamageType; traits: string[]; melee: boolean; reach: number; range?: number; reload?: number; ability: Ability;
  hand: 'main' | 'off' | 'body'; extra?: { dice: string; type: DamageType }[]; onHit?: OnHit; requiresHold?: true; group?: string; model?: string; volley?: number; bomb?: Bomb;
}

export const rangedWeapon = (a: Attack) => !!a.range && a.hand !== 'body';
export const needsReload = (a: Attack, loaded?: Creature['loaded']) => !!a.reload && loaded?.[a.id] === false;

/** The printed range is the first increment. Accuracy falls beyond it. */
export function attackLimit(attack: Attack, sixIncrements = true) {
  if (attack.melee) return attack.reach;
  if (sixIncrements) return attack.range! * 6;
  return attack.range! * (attack.traits.some(t => t.startsWith('thrown')) ? 2 : 4);
}

export interface CasterState {
  classSpells?: string[];
  cantrips: string[]; spells: string[]; slots: number; font?: { spell: 'heal' | 'harm'; left: number }; kind: 'prepared' | 'spontaneous';
  dc: number; attack: number; mod: number; focus: number; focusMax: number; focusSpells: string[]; spent: string[]; bonded?: boolean;
}

export interface HeldShield { id: string; name: string; ac: number; hardness: number; hp: number; maxHp: number; raised: boolean }
export const shieldBroken = (shield: HeldShield, hp = shield.hp) => hp * 2 <= shield.maxHp;

/** What somebody in the party is to the others. */
export interface Ties {
  /** The companion who tied a matching knot and watches this healer. */
  guardedBy?: string;
  /** The hero knows this companion’s signature while the companion waits behind. */
  teacher?: string;
  /** The other cook. Make Room is shared between these two for the whole fight. */
  cookWith?: string;
  /** Whoever this hero would do anything for. */
  sworn?: string;
  /** How far a companion trusts the hero they follow. It unlocks their signature, and devotion makes it free. */
  bond?: 'trusting' | 'devoted';
}

export interface Creature extends Ties {
  id: string; name: string; side: 'party' | 'foe'; level: number; size: 'small' | 'medium' | 'large'; traits: string[]; look: Look; portraitKey: string; about?: string;
  pos: Pt; hp: number; maxHp: number; ac: number; saves: Record<Save, number>; perception: number; initiative: number; speed: number; mods: Record<Ability, number>;
  skills: Record<Skill, number>; trained: Skill[]; expert?: Skill; vision: 'normal' | 'low-light' | 'darkvision'; metal: boolean; keyAbility?: Ability; classDc: number; bombBonus: number;
  attacks: Attack[]; altAttacks?: Attack[]; altShield?: HeldShield; shield?: HeldShield; freeHand: boolean; altFreeHand?: boolean; feats: Set<string>; /** Things picked up on the train. */ finds?: { name: string; text: string }[];
  immune: string[]; weak: Partial<Record<DamageType, number>>; resist: Partial<Record<DamageType | 'all', number>>;
  caster?: CasterState; items: Record<string, number>; role?: 'brute' | 'skirmisher' | 'archer' | 'caster';
  assisted?: Partial<Record<'fire' | 'acid', number>>;
  effects: Effect[]; persistent: Partial<Record<DamageType, string>>; dying: number; wounded: number; dead: boolean;
  turn: TurnState; reaction: boolean; loaded: Record<string, boolean>; altLoaded?: Record<string, boolean>; used: Set<string>; acted: boolean;
  /** Spent to roll twice and keep the better one, or to not die. Foes have none. */
  heroPoints: number;
  /** Fights on the party's side and thinks for itself. Falls for good, like a foe. */
  guest?: boolean;
  /** A civilian spends their turn at a fixed post while the party defends them. */
  duty?: string;
  /** The rider on the other side of the glass. */
  echoOf?: string;
}

export interface TurnState {
  actions: number; attacks: number; swings: { weapon: Attack; targets: string[] }[]; flourish: boolean; followUp?: { kind: 'grab' | 'knockdown'; target: string };
  returnTo?: Pt;
  immediateMove?: 'step' | 'escape-stride';
  escapeLocked?: true;
  shape?: 'reach' | 'widen'; lingering?: number; diagonal: number; free: Set<string>;
}

export const freshTurn = (actions = 3): TurnState => ({ actions, attacks: 0, swings: [], flourish: false, diagonal: 0, free: new Set() });

export const isHold = (effect: Effect) => effect.condition?.id === 'grabbed' || effect.condition?.id === 'restrained';
export const holdsTarget = (c: Creature, target: Creature) => target.effects.some(f => f.source === c.id && !f.rope && isHold(f));

export function condition(c: Creature, id: Condition): number {
  if (id === 'dying') return c.dying;
  if (id === 'wounded') return c.wounded;
  let v = 0;
  for (const e of c.effects) if (e.condition?.id === id) v = Math.max(v, e.condition.value);
  return v;
}

export const has = (c: Creature, feat: string) => c.feats.has(feat);
/** What's waiting to bend their next roll: 1 for the better of two, -1 for the worse, and 0 when it cancels out. */
export const fortune = (c: Creature, sure = false) => Number(sure || c.effects.some((e) => e.id === 'inspired')) - Number(c.effects.some((e) => e.id === 'foretold'));
export const deathAt = (c: Creature) => has(c, 'diehard') ? 5 : 4;
export const recoveryDC = (c: Creature) => 10 + c.dying - (has(c, 'toughness') ? 1 : 0);
export const alive = (c: Creature) => !c.dead && c.hp > 0;
export const stunnedForRound = (c: Creature) => c.effects.some(e => e.condition?.id === 'stunned' && e.expires);
export const canAct = (c: Creature) => alive(c) && !condition(c, 'unconscious') && !stunnedForRound(c);
/** Somebody the player controls. */
export const isHero = (c: Creature) => c.side === 'party' && !c.guest;
export const isUndead = (c: Creature) => c.traits.includes('undead');

export function isOffGuard(c: Creature): boolean {
  return (['off-guard', 'prone', 'grabbed', 'restrained', 'blinded', 'unconscious'] as const).some((x) => condition(c, x) > 0);
}
