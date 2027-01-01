import { classMove, FIELD_MAGIC } from './data/training';
import { weaponDice } from './progression';
import { ABILITIES, type Ability, type DamageType, type Rank, SKILLS, SKILL_IDS, type Save, type Skill, proficiency } from './core';
import type { Attack, CasterState, Creature, HeldShield } from './creature';
import { freshTurn } from './creature';
import { ARMORS, CONSUMABLES, SHIELDS, STARTING_GOLD, WEAPONS, type Weapon, type WeaponCategory } from './data/gear';
import { ANCESTRIES, BACKGROUNDS, CLASSES, type ClassFeat, DEITIES, GENERAL_FEATS } from './data/options';
import { SPELLS } from './data/spells';
import type { Look } from './look';

export interface Hands { main: string; off?: string }

/** The player's choices. Everything else about a hero is derived from this. */
export interface Build {
  id: string; name: string; ancestry: string; heritage: string; ancestryFeat: string; generalFeats: string[]; background: string; cls: string; subclass: string; second?: string;
  classFeats: string[]; keyAbility: Ability; ancestryBoosts: Ability[]; backgroundBoosts: [Ability, Ability]; freeBoosts: Ability[];
  skills: Skill[]; deity?: string; font?: 'heal' | 'harm'; domain?: string; cantrips: string[]; spells: string[];
  /** Set once a hero has grown past first level, with whatever they picked up on the way. */
  level?: number; learned?: string[];
  armor: string; hands: Hands; altHands?: Hands; items: Record<string, number>; look: Look; bio: string;
}

export function abilityMods(b: Build): Record<Ability, number> {
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, 0])) as Record<Ability, number>;
  const anc = ANCESTRIES[b.ancestry]!;
  for (const a of [...anc.boosts, ...b.ancestryBoosts, ...b.backgroundBoosts, b.keyAbility, ...b.freeBoosts]) mods[a]++;
  if (anc.flaw) mods[anc.flaw]--;
  return mods;
}

export function featSet(b: Build): Set<string> {
  const cls = CLASSES[b.cls]!;
  const sub = cls.subclasses.find((x) => x.id === b.subclass);
  const feats = new Set([b.heritage, b.ancestryFeat, b.subclass, ...b.generalFeats, ...b.classFeats, ...(b.learned ?? []), ...(sub?.grants ?? []), ...cls.features.map((x) => x.id), BACKGROUNDS[b.background]!.feat.id]);
  const training = classMove(b);
  if (training) feats.add(training.id);
  if (b.second) feats.add(b.second);
  if (ARMORS[b.armor]?.category === 'unarmored') feats.add('unarmored');
  if (b.second === 'experimental-spellshaping') feats.add('reach-spell');
  if (b.heritage === 'hold-scarred-orc') feats.add('diehard');
  if (b.heritage === 'battle-ready-orc') feats.add('intimidating-glare');
  return feats;
}

export const generalFeatSlots = (b: Build) => (b.heritage === 'versatile-human' ? 1 : 0) + (b.ancestryFeat === 'general-training' ? 1 : 0);
/** Never more than the class has left to offer, since a thesis can already grant one of the few. */
export function classFeatSlots(b: Build): number {
  const cls = CLASSES[b.cls]!;
  const owed = (cls.featAtFirst ? 1 : 0) + (b.ancestryFeat === 'natural-ambition' ? 1 : 0) + (b.subclass === 'unified' ? 1 : 0);
  return Math.min(owed, cls.feats.filter((f) => !classFeatBlocked(b, f)).length);
}

/** Why a general feat would do nothing for this hero. */
export function generalFeatBlocked(b: Build, id: string): string | null {
  const cls = CLASSES[b.cls]!;
  return cls.features.some((f) => f.id === id) || (id === 'weapon-proficiency' && cls.weapons.martial > 0) || (id.startsWith('canny') && cls.saves[id.slice(6) as Save] === 2) ? 'Your class already has this' : null;
}
export function classFeatBlocked(b: Build, feat: ClassFeat): string | null {
  if (feat.needs === 'font-heal' && b.font !== 'heal') return 'Needs a healing font';
  if (feat.needs === 'font-harm' && b.font !== 'harm') return 'Needs a harmful font';
  if (feat.needsSkill && !trainedSkills(b).includes(feat.needsSkill)) return `Needs ${feat.needsSkill}`;
  if (b.second === 'experimental-spellshaping' && feat.id === 'reach-spell') return 'Already granted by your thesis';
  return null;
}

export function grantedSkills(b: Build): Skill[] {
  const cls = CLASSES[b.cls]!;
  const list = [...cls.skills, ...(cls.subclasses.find((x) => x.id === b.subclass)?.skills ?? []), BACKGROUNDS[b.background]!.skill];
  if (b.heritage === 'battle-ready-orc') list.push('intimidation');
  return list;
}
export const trainedSkills = (b: Build): Skill[] => [...new Set([...grantedSkills(b), ...b.skills])];

export function skillPicks(b: Build): number {
  const granted = grantedSkills(b);
  const duplicates = granted.length - new Set(granted).size;
  const picks = CLASSES[b.cls]!.freeSkills + Math.max(0, abilityMods(b).int) + duplicates + (b.heritage === 'skilled-human' ? 1 : 0);
  return Math.min(picks, SKILL_IDS.length - new Set(granted).size);
}

export function spellPicks(b: Build): { cantrips: number; spells: number } {
  const c = CLASSES[b.cls]!.caster;
  if (!c) return { cantrips: 0, spells: 0 };
  const blend = b.second === 'spell-blending';
  const known = c.kind === 'spontaneous' ? 1 : 0;
  return { cantrips: c.cantrips + (blend ? 2 : 0), spells: c.slots - (blend ? 1 : 0) - known };
}

const itemPrice = (id: string) => (WEAPONS[id] ?? SHIELDS[id] ?? ARMORS[id] ?? CONSUMABLES[id])?.price ?? 0;

export function goldSpent(b: Build): number {
  const held = [b.armor, b.hands.main, b.hands.off, b.altHands?.main, b.altHands?.off].filter((x): x is string => !!x);
  const total = held.reduce((s, id) => s + itemPrice(id), 0) + Object.entries(b.items).reduce((s, [id, n]) => s + itemPrice(id) * n, 0);
  return Math.round(total * 10) / 10;
}

export function weaponRank(b: Build, w: Weapon): Rank {
  const cls = CLASSES[b.cls]!;
  const feats = featSet(b);
  const familiar =
    (feats.has('elven-weapon-familiarity') && ['longbow', 'shortbow', 'rapier'].includes(w.id)) || (feats.has('dwarven-weapon-familiarity') && ['battle-axe', 'warhammer'].includes(w.id)) ||
    (feats.has('orc-weapon-familiarity') && w.id === 'greataxe') || (feats.has('goblin-weapon-familiarity') && w.ancestry === 'goblin');
  const category: WeaponCategory = familiar && w.category === 'martial' ? 'simple' : w.category;
  let rank = cls.weapons[category];
  if (category === 'martial' && feats.has('weapon-proficiency')) rank = Math.max(rank, 1) as Rank;
  if (b.cls === 'cleric' && DEITIES[b.deity ?? '']?.weapon === w.id) rank = Math.max(rank, 1) as Rank;
  return rank;
}

export function armorRank(b: Build, category: 'unarmored' | 'light' | 'medium' | 'heavy'): Rank {
  const ranks = { ...CLASSES[b.cls]!.armor };
  if (b.subclass === 'warpriest') ranks.light = ranks.medium = 1;
  if (b.subclass === 'ruffian') ranks.medium = 1;
  if (featSet(b).has('armor-proficiency')) {
    const next = (['light', 'medium', 'heavy'] as const).find((c) => ranks[c] === 0);
    if (next) ranks[next] = 1;
  }
  return ranks[category];
}

export function handsProblem(h: Hands): string | null {
  const main = WEAPONS[h.main];
  if (!main) return 'Pick a main weapon';
  if (main.hands === 2 && h.off) return `${main.name} needs both hands`;
  return null;
}

/** Empty when the hero is ready to play. */
export function problems(b: Build): string[] {
  const out: string[] = [];
  const cls = CLASSES[b.cls]!;
  const anc = ANCESTRIES[b.ancestry]!;
  const bg = BACKGROUNDS[b.background]!;
  const need = (ok: boolean, msg: string) => { if (!ok) out.push(msg); };
  const unique = <T>(xs: T[]) => new Set(xs).size === xs.length;
  need(b.name.trim().length > 0, 'Give your hero a name');
  need(anc.heritages.some((x) => x.id === b.heritage), 'Pick a heritage');
  need(anc.feats.some((x) => x.id === b.ancestryFeat), 'Pick an ancestry feat');
  need(b.ancestryBoosts.length === anc.free && unique([...anc.boosts, ...b.ancestryBoosts]), `Assign ${anc.free} different ancestry boost${anc.free > 1 ? 's' : ''}`);
  need(bg.boosts.includes(b.backgroundBoosts[0]) && b.backgroundBoosts[0] !== b.backgroundBoosts[1], 'Assign two different background boosts');
  need(cls.subclasses.some((x) => x.id === b.subclass), `Pick a ${cls.subclassLabel.toLowerCase()}`);
  need(keyOptions(b).includes(b.keyAbility), 'Pick a key attribute');
  need(b.freeBoosts.length === 4 && unique(b.freeBoosts), 'Assign four different free boosts');
  if (cls.second) need(cls.second.options.some((x) => x.id === b.second), `Pick an ${cls.second.label.toLowerCase()}`);
  const classFeats = b.classFeats.filter((id) => cls.feats.some((x) => x.id === id && !classFeatBlocked(b, x)));
  need(classFeats.length === classFeatSlots(b) && b.classFeats.length === classFeatSlots(b) && unique(b.classFeats), `Pick ${classFeatSlots(b)} class feat${classFeatSlots(b) === 1 ? '' : 's'}`);
  need(b.generalFeats.length === generalFeatSlots(b) && unique(b.generalFeats) && b.generalFeats.every((id) => GENERAL_FEATS.some((x) => x.id === id)), `Pick ${generalFeatSlots(b)} general feat${generalFeatSlots(b) === 1 ? '' : 's'}`);
  need(b.skills.length === skillPicks(b) && unique([...new Set(grantedSkills(b)), ...b.skills]), `Pick ${skillPicks(b)} skills`);
  if (b.cls === 'cleric') {
    const deity = DEITIES[b.deity ?? ''];
    need(!!deity, 'Pick a deity');
    if (deity) {
      need(!!b.font && deity.fonts.includes(b.font), 'Pick a divine font your deity allows');
      if (b.subclass === 'cloistered') need(deity.domains.some((d) => d.id === b.domain), 'Pick a domain');
    }
  }
  const picks = spellPicks(b);
  const validSpells = (ids: string[], rank: 0 | 1) => ids.every((id) => { const x = SPELLS[id]; return !!x && x.rank === rank && !x.focus && x.traditions.includes(cls.caster!.tradition); });
  need(b.cantrips.length === picks.cantrips && unique(b.cantrips) && (!cls.caster || validSpells(b.cantrips, 0)), `Pick ${picks.cantrips} cantrips`);
  need(b.spells.length === picks.spells && (!cls.caster || validSpells(b.spells, 1)), `Pick ${picks.spells} spell${picks.spells === 1 ? '' : 's'}`);
  if (cls.caster?.kind === 'spontaneous') need(!b.spells.some((x) => cls.subclasses.find((q) => q.id === b.subclass)?.spells?.includes(x)), 'Your muse already teaches that spell');
  for (const h of [b.hands, b.altHands]) { const p = h && handsProblem(h); if (p) out.push(p); }
  need(goldSpent(b) <= STARTING_GOLD, `You’re ${Math.round((goldSpent(b) - STARTING_GOLD) * 10) / 10} gp over budget`);
  return out;
}

export function keyOptions(b: Build): Ability[] {
  const cls = CLASSES[b.cls]!;
  const extra = cls.subclasses.find((x) => x.id === b.subclass)?.keyAbility;
  return extra ? [...cls.keys, extra] : cls.keys;
}

function dieStep(die: number) { return Math.min(12, die + 2); }

function weaponAttacks(b: Build, hands: Hands, mods: Record<Ability, number>): Attack[] {
  const feats = featSet(b);
  const out: Attack[] = [];
  const count = weaponDice(b.level ?? 1);
  const add = (w: Weapon, hand: Attack['hand'], empty: boolean) => {
    const prof = proficiency(weaponRank(b, w), b.level ?? 1);
    const twoHand = w.traits.find((t) => t.startsWith('two-hand-d'));
    let die = twoHand && empty ? +twoHand.slice(10) : w.die;
    if (b.subclass === 'warpriest' && DEITIES[b.deity ?? '']?.weapon === w.id && w.category === 'simple') die = dieStep(die);
    const base = { name: w.name, type: w.type, traits: w.traits, hand, group: w.group, model: w.model } as const;
    if (w.range) {
      out.push({ ...base, id: `${hand}:${w.id}`, bonus: mods.dex + prof, dice: `${count}d${die}`, melee: false, reach: 5, range: w.range, ability: 'dex', ...(w.reload ? { reload: w.reload } : {}), ...(w.traits.includes('volley-30') ? { volley: 30 } : {}) });
      return;
    }
    const ability: Ability = w.traits.includes('finesse') && mods.dex > mods.str ? 'dex' : 'str';
    const dmg = feats.has('thief') && w.traits.includes('finesse') ? Math.max(mods.dex, mods.str) : mods.str;
    const dice = (n: number) => `${count}d${die}${n === 0 ? '' : n > 0 ? `+${n}` : n}`;
    out.push({ ...base, id: `${hand}:${w.id}`, bonus: mods[ability] + prof, dice: dice(dmg), melee: true, reach: w.traits.includes('reach') ? 10 : 5, ability });
    const thrown = w.traits.find((t) => t.startsWith('thrown-'));
    if (thrown) out.push({ ...base, id: `${hand}:${w.id}:thrown`, name: `${w.name} (thrown)`, bonus: mods.dex + prof, dice: dice(mods.str), melee: false, reach: 5, range: +thrown.slice(7), ability: 'dex' });
  };
  const offWeapon = hands.off ? WEAPONS[hands.off] : undefined;
  if (hands.main !== 'fist') add(WEAPONS[hands.main]!, 'main', !hands.off);
  if (offWeapon) add(offWeapon, 'off', false);
  add(feats.has('iron-fists') ? { ...WEAPONS.fist!, traits: ['agile', 'finesse', 'shove', 'unarmed'] } : WEAPONS.fist!, 'body', false);
  const natural = (id: string, name: string) => add({ id, name, category: 'unarmed', die: 6, type: 'piercing', hands: 1, price: 0, group: 'brawling', traits: ['finesse', 'unarmed'], model: '' }, 'body', false);
  if (feats.has('razortooth-goblin')) natural('jaws', 'Jaws');
  if (feats.has('tusks')) natural('tusks', 'Tusks');
  return out;
}

function shieldFrom(hands?: Hands): HeldShield | undefined {
  const s = hands?.off ? SHIELDS[hands.off] : undefined;
  return s && { id: s.id, name: s.name, ac: s.ac, hardness: s.hardness, hp: s.hp, maxHp: s.hp, raised: false };
}
const handsFree = (h: Hands) => (h.main === 'fist' || (WEAPONS[h.main]?.hands === 1 && !h.off)) || h.off === 'buckler';

/** From this level a hero's best skill is better still. */
const EXPERT = 3;

export function toCreature(b: Build): Creature {
  const level = b.level ?? 1;
  const mods = abilityMods(b);
  const feats = featSet(b);
  const cls = CLASSES[b.cls]!;
  const anc = ANCESTRIES[b.ancestry]!;
  const armor = ARMORS[b.armor]!;
  const strong = mods.str >= armor.str;
  const checkPenalty = strong ? 0 : armor.check;
  const trained = trainedSkills(b);
  const skills = Object.fromEntries(SKILL_IDS.map((s) => {
    const ability = SKILLS[s];
    return [s, mods[ability] + (trained.includes(s) ? proficiency(1, level) + (feats.has('night-school') ? 2 : 0) : 0) + (ability === 'str' || ability === 'dex' ? checkPenalty : 0)];
  })) as Record<Skill, number>;

  const expert = level >= EXPERT ? trained.reduce((x, y) => skills[y] > skills[x] ? y : x) : undefined;
  if (expert) skills[expert] += 2;

  const saveRank = (s: Save): Rank => (feats.has(`canny-${s}`) || (s === 'fort' && b.subclass === 'warpriest') ? 2 : cls.saves[s]);
  const save = (s: Save, a: Ability) => mods[a] + proficiency(saveRank(s), level)
    + (feats.has(s === 'will' ? 'night-school' : 'rain-or-shine') ? 2 : 0);
  const perception = mods.wis + proficiency(cls.perception, level);
  const ancestryHp = b.heritage === 'unbreakable-goblin' ? 10 : b.heritage === 'hold-scarred-orc' ? 12 : anc.hp;
  const maxHp = ancestryHp + (cls.hp + mods.con + (feats.has('night-porter') ? 2 : 0)) * level + (feats.has('toughness') ? level : 0);
  const speed = anc.speed + (feats.has('signal-runner') ? 10 : 0) + (feats.has('fleet') ? 5 : 0) + (feats.has('nimble-elf') ? 5 : 0) + Math.min(0, armor.speed + (strong ? 5 : 0));
  const shield = shieldFrom(b.hands);
  const altShield = shieldFrom(b.altHands);
  const caster = casterState(b, mods, feats);
  const resist: Partial<Record<DamageType, number>> = {};
  const innate = Math.max(1, Math.floor(level / 2));
  if (feats.has('double-lining')) resist.fire = resist.cold = 4;
  if (b.heritage === 'charhide-goblin') resist.fire = Math.max(innate, resist.fire ?? 0);
  if (feats.has('iron-rail')) resist.bludgeoning = resist.piercing = resist.slashing = 6;
  if (b.heritage === 'strong-blooded-dwarf') resist.poison = innate;

  return {
    id: b.id, name: b.name, side: 'party', level, size: anc.size, traits: [b.ancestry, 'humanoid'], look: b.look, portraitKey: b.id, pos: { x: 0, y: 0 }, hp: maxHp, maxHp,
    ac: 10 + Math.min(mods.dex, armor.dexCap) + proficiency(armorRank(b, armor.category), level) + armor.ac,
    saves: { fort: save('fort', 'con'), ref: save('ref', 'dex'), will: save('will', 'wis') }, perception, initiative: perception + (feats.has('early-service') ? 4 : 0) + (feats.has('incredible-initiative') ? 2 : 0), speed, mods, skills, trained, ...(expert && { expert }),
    vision: b.heritage === 'cavern-elf' ? 'darkvision' : anc.vision, metal: armor.metal, keyAbility: b.keyAbility, classDc: 10 + mods[b.keyAbility] + proficiency(1, level),
    bombBonus: mods.dex + proficiency(feats.has('weapon-proficiency') ? (Math.max(1, cls.weapons.martial) as Rank) : cls.weapons.martial, level),
    attacks: weaponAttacks(b, b.hands, mods), ...(b.altHands ? { altAttacks: weaponAttacks(b, b.altHands, mods), altFreeHand: handsFree(b.altHands) } : {}), ...(shield ? { shield } : {}), ...(altShield ? { altShield } : {}),
    freeHand: handsFree(b.hands), feats, immune: [], weak: {}, resist, ...(caster ? { caster } : {}), items: { ...b.items },
    effects: [], persistent: {}, dying: 0, wounded: 0, dead: false, turn: freshTurn(0), reaction: true, loaded: {}, used: new Set(), acted: false, heroPoints: 1,
  };
}

function casterState(b: Build, mods: Record<Ability, number>, feats: Set<string>): CasterState | undefined {
  const cls = CLASSES[b.cls]!;
  const sub = cls.subclasses.find((x) => x.id === b.subclass);
  const c = cls.caster;
  if (!c) {
    if (!feats.has('otherworldly-magic')) return undefined;
    const mod = mods.cha;
    return { cantrips: ['electric-arc'], spells: [], slots: 0, kind: 'prepared', dc: 10 + mod + proficiency(1, b.level ?? 1), attack: mod + proficiency(1, b.level ?? 1), mod, focus: 0, focusMax: 0, focusSpells: [], spent: [] };
  }
  const mod = mods[c.ability];
  const level = b.level ?? 1, more = level - 1, prof = proficiency(1, level);
  const cantrips = [...b.cantrips, ...(b.cls === 'bard' ? ['courageous-anthem'] : [])];
  if (feats.has('otherworldly-magic') && !cantrips.includes('electric-arc')) cantrips.push('electric-arc');
  const spells = [...b.spells, ...(sub?.spells ?? [])];
  if (c.kind === 'prepared' && spells.length) spells.push(...Array.from({ length: more }, (_, i) => spells[i % spells.length]!));
  const focusSpells = [...(sub?.focus ?? [])];
  if (b.subclass === 'cloistered') {
    const domain = DEITIES[b.deity ?? '']?.domains.find((d) => d.id === b.domain);
    if (domain) focusSpells.push(domain.spell);
  }
  const focusMax = focusSpells.length ? 1 : 0;
  const training = classMove(b);
  const classSpells = training?.tab === 'Magic' ? [training.id] : [];
  const field = FIELD_MAGIC.find(m => m.cls === b.cls && feats.has(m.id));
  if (level >= 9 && field) classSpells.push(field.id);
  return {
    ...(classSpells.length && { classSpells }),
    cantrips, spells, slots: c.kind === 'spontaneous' ? c.slots + more : 0, kind: c.kind, dc: 10 + mod + prof, attack: mod + prof, mod, focus: focusMax, focusMax, focusSpells, spent: [],
    ...(b.font && b.cls === 'cleric' ? { font: { spell: b.font, left: 4 } } : {}), ...(b.cls === 'wizard' ? { bonded: true } : {}),
  };
}
