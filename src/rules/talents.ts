import { type Build, featSet, toCreature, trainedSkills } from './character';
import { type Creature, rangedWeapon } from './creature';
import { BACKGROUNDS, CLASSES, GENERAL_FEATS } from './data/options';
import { FIELD_LESSONS } from './field-lessons';
import { SPECIALTIES } from './data/training';
import { idleFeats } from './premades';
import { TOP_LEVEL } from './progression';

export { TOP_LEVEL };

export interface Talent { id: string; name: string; text: string; use?: string }
interface Learnable extends Talent { level: number; classes: string[]; fits?: (c: Creature) => boolean }

/** Everybody gets at least this many to pick from. */
const CHOICES = 3;
const BATTLE_MEDICINE: Talent = { id: 'battle-medicine', name: 'Battle Medicine', text: BACKGROUNDS['field-medic']!.feat.desc };
const RESERVE: Talent[] = [
  { id: 'first-watch', name: 'First Watch', text: '+1 circumstance bonus to AC until the end of your first turn in round one.' },
  { id: 'second-helping', name: 'Second Helping', text: 'Regain 4 extra HP the first time you recover health in a fight.' },
];
const CASTERS = ['cleric', 'wizard', 'bard'];
const melee = (c: Creature) => c.attacks.some((a) => a.melee && a.hand === 'main');
const ranged = (c: Creature) => c.attacks.some(rangedWeapon) || !!c.altAttacks?.some(rangedWeapon);

const EVERYONE = Object.keys(CLASSES);
const LEARNABLE: Learnable[] = [
  { id: 'signal-runner', name: 'Signal Runner', text: 'Move 10 feet farther with every Stride.', level: 5, classes: EVERYONE },
  { id: 'double-lining', name: 'Double Lining', text: 'Resist 4 fire and 4 cold damage from each hit.', level: 5, classes: EVERYONE },
  { id: 'night-porter', name: 'Night Porter', text: 'Gain 2 HP per level, including levels you already earned.', level: 5, classes: EVERYONE },
  { id: 'side-by-side', name: 'Side by Side', text: 'Gain +1 status to AC next to a friend who can act.', level: 6, classes: EVERYONE },
  { id: 'cut-the-line', name: 'Cut the Line', text: 'Your Strikes deal 1d6 extra damage against foes at half HP or less.', level: 6, classes: EVERYONE },
  ...Object.entries(SPECIALTIES).map(([cls, t]) => ({ ...t, level: 7, classes: [cls] })),
  { id: 'opening-gambit', name: 'Opening Gambit', text: 'Your Strikes deal 1d6 extra damage to foes at full HP.', level: 7, classes: EVERYONE },
  { id: 'rain-or-shine', name: 'Rain or Shine', text: 'Gain +2 to Fortitude and Reflex saves.', level: 7, classes: EVERYONE },
  { id: 'second-bell', name: 'Second Bell', text: 'The first time you start a turn at half HP or less and can act, recover 20 HP.', level: 8, classes: EVERYONE },
  { id: 'early-service', name: 'Early Service', text: 'Gain +4 initiative. Your first turn in round one has an extra action.', level: 8, classes: EVERYONE },
  ...FIELD_LESSONS.map(({ cls, ...t }) => ({ ...t, level: 9, classes: [cls] })),
  { id: 'night-school', name: 'Night School', text: 'Gain +2 to all trained skills and Will saves.', level: 9, classes: EVERYONE },
  { id: 'brass-knuckles', name: 'Brass Knuckles', text: 'Your critical Strikes deal an extra 2d8 damage after doubling.', level: 9, classes: EVERYONE },
  { id: 'all-aboard', name: 'All Aboard', text: 'Once a fight, the first time you take damage, restore 15 HP to each living friend within 15 feet and yourself if still standing.', level: 10, classes: EVERYONE },
  { id: 'through-service', name: 'Through Service', text: 'Start rounds two and three with an extra action.', level: 10, classes: EVERYONE },
  { id: 'iron-rail', name: 'Iron Rail', text: 'Resist 6 bludgeoning, piercing and slashing damage.', level: 10, classes: EVERYONE },
  { id: 'intimidating-strike', name: 'Intimidating Strike', text: 'Two actions: a melee Strike that frightens whoever it hits.', level: 2, classes: ['fighter'], fits: melee },
  { id: 'lunge', name: 'Lunge', text: 'One action: a melee Strike that reaches 5 feet further.', level: 2, classes: ['fighter'], fits: melee },
  { id: 'swipe', name: 'Swipe', text: 'Spend two actions to swing once at up to two adjacent foes in reach. Share one roll at your current penalty. Counts as two attacks.', level: 4, classes: ['fighter'], fits: melee },
  { id: 'brutal-beating', name: 'Brutal Beating', text: 'Your critical melee hits frighten the target.', level: 2, classes: ['rogue'], fits: melee },
  { id: 'mobility', name: 'Mobility', text: 'Moving up to half your Speed never draws a Reactive Strike.', level: 2, classes: ['rogue', 'courier'] },
  { id: 'long-throw', name: 'Long Throw', text: 'You can Relay to a friend you see within 20 feet.', level: 2, classes: ['courier'] },
  { id: 'second-wind', name: 'Second Wind', text: 'When you Relay, heal yourself for 1d6. Once per fight.', level: 4, classes: ['courier'] },
  { id: 'dread-striker', name: 'Dread Striker', text: 'Frightened foes are off-guard to you.', level: 4, classes: ['rogue'] },
  { id: 'hunters-aim', name: 'Hunter’s Aim', text: 'Spend two actions to shoot or throw at your prey with +2 to hit. Ignore concealment and lesser cover.', level: 2, classes: ['ranger'], fits: ranged },
  { id: 'disrupt-prey', name: 'Disrupt Prey', text: 'Reactive Strike, but only against your prey.', level: 4, classes: ['ranger'], fits: melee },
  { id: 'shared-light', name: 'Shared Light', text: 'When you Heal one friend, you get half of it back yourself.', level: 2, classes: ['cleric'], fits: (c) => [c.caster?.font?.spell, ...c.caster!.spells].includes('heal') },
  { id: 'rallying-anthem', name: 'Rallying Anthem', text: 'Your Courageous Anthem also gives +1 AC.', level: 2, classes: ['bard'] },
  { id: 'overflow', name: 'Overflow', text: 'Your first spell each fight from a prepared copy, shared slot or divine font leaves that use available.', level: 2, classes: CASTERS },
  { id: 'showstopper', name: 'Showstopper', text: 'A foe your spell hits hardest frightens every foe within 10 feet of it.', level: 4, classes: CASTERS },
];

export const levelOf = (b: Build) => b.level ?? 1;

/** What a hero can pick on reaching the next level. Third level is a general feat, and the others come from the class. A class with little left to teach is topped up with general feats. Nothing is offered that they already have or couldn't use. */
export function talentsFor(b: Build, boons: string[] = []): Talent[] {
  if (levelOf(b) >= TOP_LEVEL) return [];
  const level = levelOf(b) + 1, c = toCreature(b), cls = CLASSES[b.cls]!, known = featSet(b), has = (id: string) => known.has(id) || boons.includes(id);
  const useless = (id: string) => has(id) || id.endsWith('-proficiency') || (id === 'shield-block' && !(c.shield ?? c.altShield)) || (id.startsWith('canny-') && cls.saves[id.slice(6) as 'fort'] === 2);
  const general = GENERAL_FEATS.filter((f) => !useless(f.id)).map((f) => ({ id: f.id, name: f.name, text: f.desc }));
  if (general.length < CHOICES) general.push(...RESERVE.filter(t => !has(t.id)));
  if (level === 3) return [...(trainedSkills(b).includes('medicine') && !has('battle-medicine') ? [BATTLE_MEDICINE] : []), ...general];
  const own = LEARNABLE.filter((t) => t.level <= level && t.classes.includes(b.cls) && !has(t.id) && (t.fits?.(c) ?? true)).sort((x, y) => y.level - x.level);
  const other = (id: string) => idleFeats({ ...b, altHands: undefined, classFeats: [id] })[0]?.needs;
  const first = cls.feats.filter((f) => !has(f.id) && (!f.needs || f.needs === `font-${b.font}`) && !idleFeats({ ...b, classFeats: [f.id] }).length).sort((x, y) => Number(!!other(x.id)) - Number(!!other(y.id)));
  const offers = [...own.map(({ id, name, text, use }) => ({ id, name, text, ...(use && { use }) })), ...first.map((f) => ({ id: f.id, name: f.name, text: other(f.id) ? `${f.desc} Needs ${other(f.id)}, so swap weapons first.` : f.desc }))];
  // Keep Monster Hunter as the default for melee rangers who can also throw or swap.
  if (melee(c) && offers[0]?.id === 'hunters-aim' && offers[1]?.id === 'monster-hunter') [offers[0], offers[1]] = [offers[1], offers[0]];
  // Keep a few earlier lessons in reach without burying this level’s new choices.
  if (level >= 5) return offers.slice(0, 6);
  return [...offers, ...general.slice(0, Math.max(0, CHOICES - offers.length))];
}

const NAMES = new Map<string, Talent>([...Object.values(CLASSES).flatMap((c) => c.feats), ...GENERAL_FEATS].map((f) => [f.id, { id: f.id, name: f.name, text: f.desc }] as const).concat(LEARNABLE.map((t) => [t.id, t] as const)));
for (const t of [BATTLE_MEDICINE, ...RESERVE]) NAMES.set(t.id, t);
export const knownTalent = (id: unknown): id is string => typeof id === 'string' && NAMES.has(id);
export const talent = (id: string): Talent => NAMES.get(id)!;
