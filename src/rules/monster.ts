import { type Ability, ABILITIES, boosted, SKILLS, SKILL_IDS, type Skill } from './core';
import { type Attack, type Creature, freshTurn } from './creature';
import { type Build, toCreature } from './character';
import type { Pt } from './grid';
import type { Look } from './look';
import { MONSTERS } from './data/monsters';
import { MONSTER_LOOKS } from './data/monster-looks';

export function spawnMonster(id: string, instance: number, label = ''): Creature {
  const m = MONSTERS[id];
  if (!m) throw new Error(`Unknown monster ${id}`);
  const mods = Object.fromEntries(ABILITIES.map((a, i) => [a, m.abil[i]])) as Record<Ability, number>;
  const skills = Object.fromEntries(SKILL_IDS.map((s) => [s, m.skills[s] ?? mods[SKILLS[s]]])) as Record<Skill, number>;
  const attacks = m.attacks.map((a, i): Attack => ({
    id: `m${i}`, name: a.name, bonus: a.bonus, dice: a.dice, type: a.type, traits: a.traits, melee: !a.range, reach: a.traits.includes('reach') ? 10 : 5,
    ability: a.traits.includes('finesse') || a.range ? 'dex' : 'str', hand: 'main', ...(a.range ? { range: a.range } : {}), ...(a.reload ? { reload: a.reload } : {}), ...(a.extra ? { extra: a.extra } : {}),
    ...(a.requiresHold ? { requiresHold: true } : {}), ...(a.onHit ? { onHit: a.onHit } : {}), ...(a.model ? { model: a.model } : {}), ...(a.traits.includes('volley-30') ? { volley: 30 } : {}),
  }));
  return {
    id: `foe-${instance}`, name: label ? `${m.name} ${label}` : m.name, side: 'foe', level: m.level, size: m.size, traits: m.traits, look: MONSTER_LOOKS[m.body]!, portraitKey: m.body, about: m.desc, pos: { x: 0, y: 0 },
    hp: m.hp, maxHp: m.hp, ac: m.ac, saves: { fort: m.fort, ref: m.ref, will: m.will }, perception: m.perception, initiative: m.perception, speed: m.speed, mods, skills, trained: Object.keys(m.skills) as Skill[],
    vision: m.vision, metal: false, classDc: 14 + m.level, bombBonus: 0, attacks, freeHand: true, feats: new Set(m.feats), immune: m.immune ?? [], weak: m.weak ?? {}, resist: m.resist ?? {}, items: {}, role: m.role,
    ...(m.spells ? { caster: { cantrips: m.spells.ids.filter((x) => ['ignition', 'electric-arc', 'void-warp'].includes(x)), spells: m.spells.ids.filter((x) => !['ignition', 'electric-arc', 'void-warp'].includes(x)), slots: 0, kind: 'prepared' as const, dc: m.spells.dc, attack: m.spells.attack, mod: 4, focus: 0, focusMax: 0, focusSpells: [], spent: [] } } : {}),
    effects: [], persistent: {}, dying: 0, wounded: 0, dead: false, turn: freshTurn(0), reaction: true, loaded: {}, used: new Set(), acted: false, heroPoints: 0,
  };
}

/** The difficulty setting. `step` is what it does to a foe's numbers. */
export const CHALLENGES = { easy: { name: 'Gentle', step: -1 }, normal: { name: 'By the book', step: 0 }, hard: { name: 'Merciless', step: 1 } };
export type Challenge = keyof typeof CHALLENGES;
/** Makes a foe a touch better or worse at everything, with a quarter more or less health. */
export function toughen(c: Creature, challenge: Challenge = 'normal'): Creature {
  const by = CHALLENGES[challenge].step;
  if (!by) return c;
  c.maxHp = c.hp = Math.max(1, Math.round(c.maxHp * (1 + by / 4)));
  c.ac += by; c.classDc += by; c.perception += by;
  for (const s of ['fort', 'ref', 'will'] as const) c.saves[s] += by;
  for (const a of c.attacks) a.bonus += by;
  if (c.caster) { c.caster.dc += by; c.caster.attack += by; }
  return c;
}

/** Somebody else in a particular fight. They can have a name, a face, tricks, and Hit Points of their own, and they can turn up late. With a `build` they fight as that hero would, and `id` is only what to call the part. A `guest` is on your side. */
export interface Cast {
  id: string;
  echoOf?: string;
  build?: Build;
  guest?: boolean;
  duty?: string;
  name?: string;
  look?: Look;
  hp?: number;
  /** Override automatic size adjustment with base HP for 1–4 heroes, before level growth. */
  hpByParty?: [number, number?, number?, number?];
  /** Levels of extra growth to leave off this opponent against one or two heroes. */
  easeBy?: [solo: number, duo: number];
  /** Keep a participant required by the objective, even for a solo hero. */
  essential?: true;
  /** A named extra with no lines only appears if they fight. */
  combatOnly?: true;
  feats?: string[];
  round?: number;
  /** Stagger the same wave for someone making the trip alone. */
  soloRound?: number;
  /** The level of the heroes it faces, when they are past their first. */
  against?: number;
  /** Where they are standing, if it matters. */
  at?: Pt;
  /** Look toward this square for the introduction, until conversation or combat takes over. */
  facing?: Pt;
  /** What they carry before drawing weapons. */
  holding?: { main?: string; off?: string };
}

/** Party size every story fight is written for. */
const FULL = 4;
/** The same fight for stronger heroes or fewer of them. A smaller party meets fewer hangers-on, then weaker foes. Guests stay, and so does whoever is listed first, who is the leader if there is one and tires sooner the fewer of you there are. */
export function fit(cast: Cast[], heroes: number, level = 1): Cast[] {
  let missing = Math.max(0, FULL - heroes);
  const kept = [...cast];
  for (let i = cast.length - 1; i > 0 && missing > 0 && kept.filter((x) => !x.guest).length > 1; i--) if (!cast[i]!.guest && !cast[i]!.essential) { kept.splice(i, 1); missing--; }
  const short = Math.max(0, FULL - heroes);
  return kept.map(({ hpByParty, easeBy, soloRound, ...role }, i) => {
    if (heroes === 1 && soloRound) role.round = soloRound;
    const hp = hpByParty?.[heroes - 1];
    const less = missing * 0.2 + (i ? 0 : short * short * 0.045);
    if (hp !== undefined) role.hp = hp;
    else if (!role.guest && less) {
      const base = role.hp ?? spawnGroup([role])[0]!.maxHp;
      role.hp = Math.max(1, Math.round(base * (1 - Math.min(0.75, less))));
    }
    // Against a lone traveller, fewer hit points cannot prevent a boss
    // from dropping them with one critical hit. Adjust growth before spawning.
    const growth = level - (role.guest ? 0 : easeBy?.[heroes - 1] ?? 0);
    if (growth > 1) role.against = growth;
    return role;
  });
}

/** Small parties still meet named speakers. Keep combatants first so they hold their places when a fight starts. */
export function introduce(cast: Cast[], heroes: number, level = 1): Cast[] {
  const fighting = fit(cast, heroes, level);
  const present = new Set(fighting.map(c => c.name));
  return fighting.concat(cast.filter(c => !c.combatOnly && c.name && !present.has(c.name) && (c.round ?? 1) <= 1));
}

/** Keeps a foe worth fighting as the heroes grow. */
function grown(c: Creature, by: number): Creature {
  c.level += by; c.maxHp = c.hp = Math.round(c.maxHp * (1 + by * 0.25)); c.ac += by; c.classDc += by; c.perception += by; c.initiative += by;
  for (const s of ['fort', 'ref', 'will'] as const) c.saves[s] += by;
  for (const s of c.trained) c.skills[s] += by;
  for (const a of c.attacks) { a.bonus += by; a.dice = boosted(a.dice, { flat: by * 2 }); }
  if (c.caster) { c.caster.dc += by; c.caster.attack += by; }
  return c;
}

/** Numbers duplicates so the log can tell two rats apart. */
export function spawnGroup(cast: (string | Cast)[]): Creature[] {
  const seen = new Map<string, number>(), ids = cast.map((x) => (typeof x === 'string' ? x : x.id));
  return cast.map((x, i) => {
    const role = typeof x === 'string' ? { id: x } : x;
    const n = (seen.get(role.id) ?? 0) + 1;
    if (!role.name && !role.build) seen.set(role.id, n);
    const label = ids.filter(id => id === role.id).length > 1 ? String(n) : '';
    const c = role.build ? toCreature(role.build) : spawnMonster(role.id, i, label);
    if (role.build) { c.id = `foe-${i}`; c.side = 'foe'; c.heroPoints = 0; }
    if (role.echoOf) c.echoOf = role.echoOf;
    if (role.name) c.name = role.name;
    if (role.look) c.look = role.look;
    if (role.hp !== undefined) c.hp = c.maxHp = role.hp;
    for (const feat of role.feats ?? []) c.feats.add(feat);
    if (role.against && !role.build) grown(c, role.against - 1);
    if (role.guest) {
      c.side = 'party'; c.guest = true;
      if (role.holding?.main === 'axe' && c.attacks[0]?.model === 'club') {
        // Use the haft so a saved rescue still deals the same bludgeoning damage.
        c.attacks[0].name = 'Axe haft';
        c.attacks[0].model = 'axe';
        c.about = 'The driver keeps the dead away from his passengers with the handle of a fire axe.';
      }
      if (role.duty) {
        c.about = c.duty = role.duty;
        c.attacks = []; c.feats.clear(); c.speed = 0;
        delete c.caster;
      }
    }
    return c;
  });
}
