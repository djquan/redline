import { type Build, classFeatSlots, generalFeatSlots, goldSpent, grantedSkills, keyOptions, problems, skillPicks, spellPicks, weaponRank, armorRank, classFeatBlocked, generalFeatBlocked, toCreature } from './character';
import { ABILITIES, type Ability, SKILL_IDS, type Skill } from './core';
import type { Attack } from './creature';
import { ARMORS, STARTING_GOLD, WEAPONS } from './data/gear';
import { ANCESTRIES, BACKGROUNDS, CLASSES, DEITIES, GENERAL_FEATS } from './data/options';
import { spellsFor } from './data/spells';
import { CLOTHS, GREENS, HAIRS, type Look, SKINS } from './look';

const look = (body: Look['body'], o: Partial<Look>): Look => ({ body, skin: SKINS[1]!, hair: HAIRS[1]!, cloth: CLOTHS[0]!, accent: CLOTHS[2]!, scale: 1, headgear: false, cape: false, features: [], ...o });

export const PREMADES: Build[] = [
  {
    id: 'maren', name: 'Maren Holt', bio: 'Held Tollgate Bridge for a night and a morning. She doesn’t drink with people who call it a siege.', ancestry: 'human', heritage: 'versatile-human', ancestryFeat: 'natural-ambition', generalFeats: ['toughness'],
    background: 'warrior', cls: 'fighter', subclass: 'fighter-athletics', classFeats: ['sudden-charge', 'reactive-shield'], keyAbility: 'str', ancestryBoosts: ['str', 'con'], backgroundBoosts: ['str', 'wis'], freeBoosts: ['str', 'dex', 'con', 'wis'],
    skills: ['acrobatics', 'survival', 'society'], cantrips: [], spells: [], armor: 'breastplate', hands: { main: 'longsword', off: 'steel-shield' }, items: { 'healing-potion': 1 },
    look: look('Knight', { skin: SKINS[2]!, hair: HAIRS[1]!, cloth: CLOTHS[0]!, accent: CLOTHS[0]!, cape: true, features: ['harness'] }),
  },
  {
    id: 'pip', name: 'Pip Underlark', bio: 'Has never stolen anything. Things follow him home.', ancestry: 'halfling', heritage: 'gutsy-halfling', ancestryFeat: 'halfling-luck', generalFeats: [],
    background: 'criminal', cls: 'rogue', subclass: 'thief', classFeats: ['twin-feint'], keyAbility: 'dex', ancestryBoosts: ['con'], backgroundBoosts: ['dex', 'cha'], freeBoosts: ['dex', 'con', 'wis', 'cha'],
    skills: ['acrobatics', 'deception', 'diplomacy', 'intimidation', 'medicine', 'society', 'performance', 'survival'], cantrips: [], spells: [], armor: 'studded', hands: { main: 'shortsword', off: 'dagger' }, altHands: { main: 'shortbow' }, items: { 'elixir-of-life': 1 },
    look: look('Rogue', { skin: SKINS[1]!, hair: HAIRS[2]!, cloth: CLOTHS[3]!, accent: CLOTHS[1]!, scale: 0.76, features: ['pockets'] }),
  },
  {
    id: 'brannoch', name: 'Brannoch Emberhand', bio: 'A smith who heard a voice in the coals and argued with it until they were friends.', ancestry: 'dwarf', heritage: 'ancient-blooded-dwarf', ancestryFeat: 'dwarven-weapon-familiarity', generalFeats: [],
    background: 'field-medic', cls: 'cleric', subclass: 'warpriest', classFeats: [], keyAbility: 'wis', ancestryBoosts: ['str'], backgroundBoosts: ['wis', 'str'], freeBoosts: ['wis', 'str', 'con', 'dex'], deity: 'korrin', font: 'heal',
    skills: ['athletics', 'crafting'], cantrips: ['divine-lance', 'guidance', 'shield', 'vitality-lash', 'light'], spells: ['bless', 'runic-weapon'], armor: 'scale', hands: { main: 'warhammer', off: 'steel-shield' }, altHands: { main: 'fist' }, items: { 'healing-potion': 1 },
    look: look('Barbarian', { skin: SKINS[1]!, hair: HAIRS[2]!, cloth: CLOTHS[1]!, accent: CLOTHS[2]!, scale: 0.84, features: ['beard', 'braids'] }),
  },
  {
    id: 'ilyrene', name: 'Ilyrene Vash', bio: 'Expelled for being right about the Rift, eleven years early and in front of the wrong dean.', ancestry: 'elf', heritage: 'whisper-elf', ancestryFeat: 'nimble-elf', generalFeats: [],
    background: 'scholar', cls: 'wizard', subclass: 'battle-magic', second: 'experimental-spellshaping', classFeats: [], keyAbility: 'int', ancestryBoosts: ['con'], backgroundBoosts: ['int', 'dex'], freeBoosts: ['int', 'dex', 'con', 'wis'],
    skills: ['occultism', 'society', 'crafting', 'nature', 'medicine', 'stealth', 'religion'], cantrips: ['electric-arc', 'ignition', 'frostbite', 'telekinetic-projectile', 'shield'], spells: ['breathe-fire', 'fear'], armor: 'clothing', hands: { main: 'staff' }, items: { 'healing-potion': 2 },
    look: look('Mage', { skin: SKINS[0]!, hair: HAIRS[4]!, cloth: CLOTHS[6]!, accent: CLOTHS[5]!, headgear: true, cape: true, features: ['ears', 'scholar-hat'] }),
  },
  {
    id: 'grukka', name: 'Grukka Two-Rivers', bio: 'Tracks for a living. Prefers quarry that has it coming.', ancestry: 'orc', heritage: 'hold-scarred-orc', ancestryFeat: 'orc-ferocity', generalFeats: [],
    background: 'hunter', cls: 'ranger', subclass: 'flurry', classFeats: ['twin-takedown'], keyAbility: 'str', ancestryBoosts: ['str', 'dex'], backgroundBoosts: ['dex', 'str'], freeBoosts: ['str', 'dex', 'con', 'wis'],
    skills: ['athletics', 'nature', 'intimidation', 'stealth', 'acrobatics'], cantrips: [], spells: [], armor: 'hide', hands: { main: 'hatchet', off: 'hatchet' }, altHands: { main: 'shortbow' }, items: { 'elixir-of-life': 2 },
    look: look('Barbarian', { skin: GREENS[2]!, hair: HAIRS[0]!, cloth: CLOTHS[3]!, accent: CLOTHS[7]!, scale: 1.05, features: ['tusks', 'mantle'], headgear: true }),
  },
  {
    id: 'fizzwick', name: 'Fizzwick the Loud', bio: 'Banned from four taverns and one coronation. Working on a ballad about all five.', ancestry: 'goblin', heritage: 'charhide-goblin', ancestryFeat: 'burn-it', generalFeats: [],
    background: 'entertainer', cls: 'bard', subclass: 'maestro', classFeats: [], keyAbility: 'cha', ancestryBoosts: ['con'], backgroundBoosts: ['cha', 'dex'], freeBoosts: ['cha', 'dex', 'con', 'wis'],
    skills: ['acrobatics', 'deception', 'diplomacy', 'intimidation', 'stealth'], cantrips: ['telekinetic-projectile', 'haunting-hymn', 'guidance', 'shield', 'daze'], spells: ['fear'], armor: 'studded', hands: { main: 'rapier' }, altHands: { main: 'shortbow' }, items: { 'elixir-of-life': 1 },
    look: look('Rogue', { skin: GREENS[0]!, hair: HAIRS[6]!, cloth: CLOTHS[4]!, accent: CLOTHS[2]!, scale: 0.74, features: ['goblin-ears', 'lute'], cape: true }),
  },
];

const BODY_FOR: Record<string, Look['body']> = { fighter: 'Knight', rogue: 'Rogue', cleric: 'Knight', wizard: 'Mage', ranger: 'Rogue_Hooded', bard: 'Rogue', courier: 'Rogue_Hooded' };
export const FEATURES_FOR: Record<string, Look['features']> = { human: [], elf: ['ears'], dwarf: ['beard'], halfling: [], goblin: ['goblin-ears'], orc: ['tusks'] };
export const SCALE_FOR: Record<string, number> = { human: 1, elf: 1.03, dwarf: 0.84, halfling: 0.76, goblin: 0.74, orc: 1.06 };
export const skinsFor = (ancestry: string) => (ancestry === 'goblin' || ancestry === 'orc' ? GREENS : SKINS);

type Random = () => number;
const pick = <T>(r: Random, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
function sample<T>(r: Random, xs: readonly T[], n: number): T[] {
  const pool = [...xs], out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]!);
  return out;
}

const NAMES: Record<string, string[]> = {
  human: ['Tobin Ash', 'Serah Quill', 'Odran Pike', 'Wenna Crane', 'Isolt Marrow'], elf: ['Caelith', 'Vaelin Dusk', 'Sorrel Thane', 'Imriel'], dwarf: ['Hulda Ironbraid', 'Torvek', 'Dagna Coalhand', 'Orrin Slate'],
  halfling: ['Dilly Fennow', 'Corin Tack', 'Bess Merrow', 'Jory Thimble'], goblin: ['Snikket', 'Vex', 'Mudge', 'Rikrik'], orc: ['Urzha', 'Karg Ninefingers', 'Mogra', 'Thokk'],
};
export const randomName = (ancestry: string, r: Random = Math.random) => pick(r, NAMES[ancestry]!);

export function defaultHands(b: Build): Build['hands'] {
  const strong = b.keyAbility === 'str' || b.freeBoosts.includes('str');
  switch (b.cls) {
    case 'fighter': {
      const main = b.keyAbility === 'dex' ? 'rapier' : 'longsword';
      if (b.classFeats.includes('double-slice')) return { main, off: 'dagger' };
      return { main, off: b.keyAbility === 'dex' || b.classFeats.includes('snagging-strike') ? 'buckler' : 'steel-shield' };
    }
    case 'courier': return { main: b.keyAbility === 'str' ? 'longsword' : 'rapier' };
    case 'rogue': return { main: 'shortsword', off: 'dagger' };
    case 'cleric': return b.subclass === 'warpriest' ? { main: 'mace', off: 'wooden-shield' } : { main: 'staff' };
    case 'ranger':
      if (b.classFeats.includes('twin-takedown') || (strong && !b.classFeats.includes('hunted-shot'))) return { main: 'hatchet', off: 'hatchet' };
      return { main: 'shortbow' };
    case 'bard': return { main: 'rapier' };
    default: return { main: 'staff' };
  }
}

/**
 * Keeps a build legal after a choice changes: drops picks that no longer apply and fills the gaps.
 * Choices that are still valid are never touched.
 */
export function settle(b: Build, r: Random = Math.random): Build {
  const n: Build = structuredClone(b);
  const anc = ANCESTRIES[n.ancestry]!, bg = BACKGROUNDS[n.background]!, cls = CLASSES[n.cls]!;
  const keep = <T>(xs: T[], ok: (x: T) => boolean, count: number, from: readonly T[]) => {
    const kept = [...new Set(xs)].filter(ok).slice(0, count);
    return [...kept, ...sample(r, from.filter((x) => ok(x) && !kept.includes(x)), count - kept.length)];
  };
  if (!anc.heritages.some((x) => x.id === n.heritage)) n.heritage = pick(r, anc.heritages).id;
  if (!anc.feats.some((x) => x.id === n.ancestryFeat)) n.ancestryFeat = pick(r, anc.feats).id;
  if (!cls.subclasses.some((x) => x.id === n.subclass)) n.subclass = pick(r, cls.subclasses).id;
  if (!cls.second) delete n.second; else if (!cls.second.options.some((x) => x.id === n.second)) n.second = cls.second.options[0]!.id;
  if (!keyOptions(n).includes(n.keyAbility)) n.keyAbility = keyOptions(n)[0]!;
  const favored: Ability[] = [n.keyAbility, ...(['dex', 'con', 'wis', 'str', 'cha', 'int'] as Ability[]).filter((a) => a !== n.keyAbility)];
  const topUp = (xs: Ability[], ok: (a: Ability) => boolean, count: number) => { const kept = [...new Set(xs)].filter(ok).slice(0, count); return [...kept, ...favored.filter((a) => ok(a) && !kept.includes(a)).slice(0, count - kept.length)]; };
  n.ancestryBoosts = topUp(n.ancestryBoosts, (a) => !anc.boosts.includes(a), anc.free);
  if (!bg.boosts.includes(n.backgroundBoosts[0])) n.backgroundBoosts = [bg.boosts.includes(n.keyAbility) ? n.keyAbility : bg.boosts[0], n.backgroundBoosts[1]];
  if (n.backgroundBoosts[0] === n.backgroundBoosts[1]) n.backgroundBoosts = [n.backgroundBoosts[0], favored.find((a) => a !== n.backgroundBoosts[0])!];
  n.freeBoosts = topUp(n.freeBoosts, (a) => ABILITIES.includes(a), 4);

  if (n.cls === 'cleric') {
    const deity = DEITIES[n.deity ?? ''] ?? pick(r, Object.values(DEITIES));
    n.deity = deity.id;
    if (!n.font || !deity.fonts.includes(n.font)) n.font = deity.fonts[0]!;
    if (n.subclass !== 'cloistered') delete n.domain; else if (!deity.domains.some((d) => d.id === n.domain)) n.domain = deity.domains[0]!.id;
  } else { delete n.deity; delete n.font; delete n.domain; }

  n.generalFeats = keep(n.generalFeats, (x) => GENERAL_FEATS.some((g) => g.id === x) && !generalFeatBlocked(n, x), generalFeatSlots(n), GENERAL_FEATS.map((x) => x.id));
  const granted = new Set(grantedSkills(n));
  n.skills = keep<Skill>(n.skills, (s) => !granted.has(s), skillPicks(n), SKILL_IDS);
  n.classFeats = keep(n.classFeats, (x) => { const f = cls.feats.find((q) => q.id === x); return !!f && !classFeatBlocked(n, f); }, classFeatSlots(n), cls.feats.map((x) => x.id));

  const picks = spellPicks(n);
  const trad = cls.caster?.tradition;
  const cantrips = trad ? spellsFor(trad, 0).map((x) => x.id) : [];
  const taught = cls.caster?.kind === 'spontaneous' ? (cls.subclasses.find((x) => x.id === n.subclass)?.spells ?? []) : [];
  const spells = trad ? spellsFor(trad, 1).map((x) => x.id).filter((x) => !taught.includes(x)) : [];
  n.cantrips = keep(n.cantrips, (x) => cantrips.includes(x), picks.cantrips, cantrips);
  const keptSpells = n.spells.filter((x) => spells.includes(x)).slice(0, picks.spells);
  n.spells = [...keptSpells, ...sample(r, spells.filter((x) => !keptSpells.includes(x)), picks.spells - keptSpells.length)];
  return n;
}

/** Class feats this kit gives no use for, and what each is missing. */
export function idleFeats(b: Build): { id: string; needs: string }[] {
  const c = toCreature(b), sets = [c.attacks, c.altAttacks ?? []], blades = (xs: Attack[]) => xs.filter((a) => a.melee && (a.hand === 'main' || a.hand === 'off')).length;
  const bow = sets.some((xs) => xs.some((a) => a.range && !a.reload && a.hand === 'main' && !a.traits.some((t) => t.startsWith('thrown')))), pair = sets.some((xs) => blades(xs) > 1), blade = sets.some((xs) => blades(xs) > 0);
  const snag = sets.some((xs, i) => (i ? c.altFreeHand : c.freeHand) && xs.some(a => a.melee && a.hand === 'main'));
  const has: Record<string, [boolean, string]> = {
    'point-blank-stance': [sets.some(xs => xs.some(a => a.range && a.hand !== 'body')), 'a ranged weapon'],
    'hunted-shot': [bow, 'a bow'], 'twin-takedown': [pair, 'a melee weapon in each hand'], 'double-slice': [pair, 'a melee weapon in each hand'], 'twin-feint': [pair, 'a melee weapon in each hand'],
    'reactive-shield': [!!(c.shield ?? c.altShield), 'a shield'], 'sudden-charge': [blade, 'a melee weapon'], 'vicious-swing': [blade, 'a melee weapon'], 'exacting-strike': [blade, 'a melee weapon'], 'snagging-strike': [snag, 'a one-handed weapon and a free hand'],
  };
  return b.classFeats.flatMap((id) => (has[id] && !has[id][0] ? [{ id, needs: has[id][1] }] : []));
}

/** Starter gear a class can actually use. Called when the class changes. */
export function outfit(b: Build): Build {
  const n = structuredClone(b);
  n.hands = defaultHands(n);
  delete n.altHands;
  if (n.hands.main === 'shortbow') n.altHands = { main: 'shortsword' };
  else if (n.classFeats.includes('hunted-shot') || n.classFeats.includes('point-blank-stance')) n.altHands = { main: 'shortbow' };
  else if (n.classFeats.includes('double-slice')) {
    if (n.classFeats.includes('reactive-shield')) n.altHands = { main: 'shortsword', off: 'buckler' };
    if (n.classFeats.includes('snagging-strike')) n.altHands = { main: 'shortsword' };
  }
  const order = ['breastplate', 'chain-mail', 'scale', 'hide', 'chain-shirt', 'studded', 'leather', 'clothing'];
  const heavy = n.keyAbility === 'str' || n.subclass === 'warpriest';
  const affordable = (id: string) => { const t = { ...n, armor: id, items: {} }; return goldSpent(t) <= STARTING_GOLD - 3; };
  n.armor = order.find((id) => { const a = ARMORS[id]!; return armorRank(n, a.category) > 0 && affordable(id) && (heavy ? true : a.category !== 'medium'); }) ?? 'clothing';
  n.items = goldSpent({ ...n, items: { 'healing-potion': 1 } }) <= STARTING_GOLD ? { 'healing-potion': 1 } : { 'elixir-of-life': 1 };
  if (goldSpent(n) > STARTING_GOLD) n.items = {};
  if (weaponRank(n, WEAPONS[n.hands.main]!) === 0) n.hands = { main: 'club' };
  return n;
}

export function restyle(b: Build): Build {
  return { ...b, look: { ...b.look, body: BODY_FOR[b.cls]!, scale: SCALE_FOR[b.ancestry]!, features: b.cls === 'courier' ? [...FEATURES_FOR[b.ancestry]!, 'satchel'] : FEATURES_FOR[b.ancestry]!, headgear: b.cls === 'wizard', cape: ['wizard', 'cleric'].includes(b.cls), skin: skinsFor(b.ancestry).includes(b.look.skin) ? b.look.skin : skinsFor(b.ancestry)[1]! } };
}

/** `crypto.randomUUID` only exists on HTTPS and localhost, and this has to work on a home network. */
export const newId = () => `hero-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function randomBuild(id: string, r: Random = Math.random, fixed: Partial<Pick<Build, 'cls' | 'ancestry'>> = {}): Build {
  const ancestry = fixed.ancestry ?? pick(r, Object.keys(ANCESTRIES));
  const cls = fixed.cls ?? pick(r, Object.keys(CLASSES));
  const seed: Build = {
    id, name: randomName(ancestry, r), bio: '', ancestry, heritage: '', ancestryFeat: '', generalFeats: [], background: pick(r, Object.keys(BACKGROUNDS)), cls, subclass: pick(r, CLASSES[cls]!.subclasses).id, classFeats: [],
    keyAbility: pick(r, CLASSES[cls]!.keys), ancestryBoosts: [], backgroundBoosts: ['str', 'str'], freeBoosts: [], skills: [], cantrips: [], spells: [], armor: 'clothing', hands: { main: 'fist' }, items: {},
    look: look('Rogue', { skin: pick(r, skinsFor(ancestry)), hair: pick(r, HAIRS), cloth: pick(r, CLOTHS), accent: pick(r, CLOTHS) }),
  };
  const built = restyle(outfit(settle(seed, r)));
  const left = problems(built);
  if (left.length) throw new Error(`Random build is illegal: ${left.join('; ')}`);
  return built;
}

/** Four people who would plausibly have met: no two share a class or a name. */
export function randomParty(r: Random = Math.random): Build[] {
  const classes = Object.keys(CLASSES), out: Build[] = [];
  while (out.length < 4) {
    const cls = classes.splice(Math.floor(r() * classes.length), 1)[0]!;
    let b = randomBuild(newId(), r, { cls });
    while (out.some((x) => x.name === b.name)) b = randomBuild(newId(), r, { cls });
    out.push(b);
  }
  return out;
}
