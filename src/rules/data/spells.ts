import { heightenedDice, spellRank } from '../progression';
import type { Attack } from '../creature';
import { type WeaponHand, runicText, surgeText } from '../weapon-spells';
import { shieldHardness } from '../shield';
import { fireRayText } from '../fire-ray';
import { forceBoltDice, legacyShard, shardLabel, shardsPerAction } from '../barrage';
import { LIGHT_RANGE, lightText } from '../light';
import type { Encounter } from '../encounter';
import { channelPower, isChannel } from '../channel';
import type { DamageType, Save } from '../core';

export type Tradition = 'arcane' | 'divine' | 'occult';
export type Target =
  | { kind: 'self' }
  | { kind: 'creature'; range: number; who: 'foe' | 'ally' | 'any'; count?: number; undeadOnly?: boolean; livingOnly?: boolean }
  | { kind: 'fold'; range: number; radius: number }
  | { kind: 'burst'; range: number; radius: number }
  | { kind: 'cone'; length: number }
  | { kind: 'emanation'; radius: number };

export interface Fx { shape: 'bolt' | 'arc' | 'cone' | 'burst' | 'beam' | 'aura' | 'touch' | 'strike'; color: string }

/** One way to cast a spell. Spells with variable actions list several. */
export interface SpellForm { actions: 0 | 1 | 2 | 3; target: Target; label?: string; weapon?: Attack; runicHand?: WeaponHand }

export interface Spell {
  id: string; name: string; rank: 0 | 1 | 3 | 5; once?: true; traditions: Tradition[]; traits: string[]; forms: SpellForm[]; desc: string; fx: Fx;
  defense?: 'ac' | Save; damage?: { dice: string; type: DamageType }[]; focus?: boolean; beneficial?: boolean;
}

const foe = (range: number, count = 1): Target => ({ kind: 'creature', range, who: 'foe', count });
const ally = (range: number, count = 1): Target => ({ kind: 'creature', range, who: 'ally', count });
const self: Target = { kind: 'self' };
const cone = (length: number): Target => ({ kind: 'cone', length });

type Opts = Omit<Partial<Spell>, 'fx' | 'traits'> & { traits: string; fx: [Fx['shape'], string]; actions?: 1 | 2 | 3; target?: Target };
function s(id: string, name: string, rank: Spell['rank'], trad: string, o: Opts): Spell {
  const { traits, fx, actions = 2, target = self, ...rest } = o;
  return {
    id, name, rank, desc: '', forms: [{ actions, target }], ...rest,
    traditions: [...trad].map((c) => ({ a: 'arcane', d: 'divine', o: 'occult' })[c] as Tradition),
    traits: traits.split(' '), fx: { shape: fx[0], color: fx[1] },
  };
}

export const RETURN_HP = 24;
export const WARD = `Stay at 1 HP on the next lethal blow, then heal ${RETURN_HP} HP.`;

const M = 'concentrate manipulate';

export const SPELLS: Record<string, Spell> = Object.fromEntries([
  s('fold-the-map', 'Fold the Map', 5, 'a', { once: true, traits: 'force concentrate', actions: 1, target: { kind: 'fold', range: 30, radius: 10 },
    defense: 'ref', damage: [{ dice: '4d6', type: 'force' }], fx: ['burst', '#c28bff'],
    desc: 'Teleport up to 30 feet to an open square you see. Escape grabs without provoking reactions. Foes within 10 feet of where you left take 4d6 force, half on a Reflex save.' }),
  s('promised-return', 'Promised Return', 5, 'd', { once: true, traits: 'healing concentrate', target: ally(30), actions: 1,
    beneficial: true, fx: ['touch', '#ffbf75'],
    desc: `Ward yourself or a friend within 30 feet. The next blow that would drop them leaves 1 HP and heals ${RETURN_HP} HP. If already down, heal ${RETURN_HP} HP now instead.` }),
  s('whistle-stop', 'Whistle Stop', 5, 'o', { once: true, traits: 'auditory sonic concentrate', target: cone(20),
    defense: 'fort', damage: [{ dice: '5d8', type: 'sonic' }], fx: ['cone', '#59e2cf'],
    desc: 'Foes in a 20-foot cone take 5d8 sonic damage, lose their reaction and slide back 10 feet. A Fortitude save halves damage and stops the slide. A critical save avoids all effects.' }),
  s('gravity-well', 'Gravity Well', 3, 'a', { once: true, traits: `force ${M}`, target: { kind: 'burst', radius: 10, range: 60 },
    defense: 'ref', damage: [{ dice: '4d6', type: 'force' }], fx: ['burst', '#bf92ff'],
    desc: 'A 10-foot burst deals 4d6 force to friends and foes. A Reflex save halves the damage. On a failure, pull them 10 feet toward the center.' }),
  s('dawn-bell', 'Dawn Bell', 3, 'd', { once: true, traits: `healing vitality ${M}`, target: { kind: 'emanation', radius: 15 },
    beneficial: true, defense: 'fort', damage: [{ dice: '3d8', type: 'vitality' }], fx: ['aura', '#ffd079'],
    desc: 'You and friends within 15 feet recover 3d8 HP and shake off fear. Undead foes take that much damage, half on a Fortitude save.' }),
  s('miss-a-beat', 'Miss a Beat', 3, 'o', { once: true, traits: `sonic ${M}`, target: foe(60, 2),
    defense: 'will', damage: [{ dice: '3d6', type: 'sonic' }], fx: ['bolt', '#ff83b4'],
    desc: 'Up to two foes take 3d6 sonic damage. A Will save halves the damage. On a failure, lose one action next turn.' }),
  s('caustic-blast', 'Caustic Blast', 0, 'a', { traits: `acid ${M}`, target: { kind: 'burst', range: 30, radius: 5 }, defense: 'ref', damage: [{ dice: '1d8', type: 'acid' }], fx: ['burst', '#9bd13c'], desc: 'Acid detonates in a 5-foot burst. 1d8 acid, half on a Reflex save. A critical failure adds 1 persistent acid.' }),
  s('daze', 'Daze', 0, 'ado', { traits: `mental nonlethal ${M}`, target: foe(60), defense: 'will', damage: [{ dice: '1d6', type: 'mental' }], fx: ['strike', '#c68cff'], desc: 'A mental jolt. 1d6 mental, half on a Will save. Stunned 1 on a critical failure.' }),
  s('divine-lance', 'Divine Lance', 0, 'd', { traits: `attack spirit ${M}`, target: foe(60), defense: 'ac', damage: [{ dice: '2d4', type: 'spirit' }], fx: ['beam', '#ffe39a'], desc: 'A beam of divine energy. Spell attack for 2d4 spirit.' }),
  s('electric-arc', 'Electric Arc', 0, 'a', { traits: `electricity ${M}`, target: foe(30, 2), defense: 'ref', damage: [{ dice: '2d4', type: 'electricity' }], fx: ['arc', '#8fd0ff'], desc: 'Lightning leaps between one or two targets. 2d4 electricity each, half on a Reflex save.' }),
  s('frostbite', 'Frostbite', 0, 'a', { traits: `cold ${M}`, target: foe(60), defense: 'fort', damage: [{ dice: '2d4', type: 'cold' }], fx: ['bolt', '#bfefff'], desc: 'Biting cold. 2d4 cold, half on a Fortitude save. Weakness 1 to bludgeoning on a critical failure.' }),
  s('guidance', 'Guidance', 0, 'do', { traits: 'concentrate', actions: 1, target: ally(30), beneficial: true, fx: ['touch', '#fff0b8'], desc: '+1 status on one attack roll, save, Perception or skill check before your next turn. The target chooses before rolling. Once per target per encounter.' }),
  s('haunting-hymn', 'Haunting Hymn', 0, 'do', { traits: `auditory sonic ${M}`, target: cone(15), defense: 'fort', damage: [{ dice: '1d8', type: 'sonic' }], fx: ['cone', '#e6b8ff'], desc: 'A jarring hymn in a 15-foot cone. 1d8 sonic, half on a Fortitude save.' }),
  s('ignition', 'Ignition', 0, 'a', { traits: `attack fire ${M}`, target: foe(30), defense: 'ac', damage: [{ dice: '2d4', type: 'fire' }], fx: ['bolt', '#ff8a3c'], desc: 'Spell attack for 2d4 fire (2d6 against an adjacent foe). A critical hit adds 1d4 persistent fire.' }),
  s('light', 'Light', 0, 'ado', { traits: 'concentrate light manipulate', target: ally(LIGHT_RANGE), beneficial: true, fx: ['touch', '#fff6d0'], desc: lightText(1) }),
  s('shield', 'Shield', 0, 'ado', { traits: 'concentrate force', actions: 1, beneficial: true, fx: ['touch', '#9fc7ff'], desc: '+1 circumstance bonus to AC until your next turn. Block a physical attack or magic (Hardness 5). Blocking spends your reaction and ends Shield for the fight.' }),
  s('telekinetic-projectile', 'Telekinetic Projectile', 0, 'ao', { traits: `attack ${M}`, target: foe(30), defense: 'ac', damage: [{ dice: '2d6', type: 'bludgeoning' }], fx: ['bolt', '#b9a58a'], desc: 'Hurl loose debris. Spell attack for 2d6 bludgeoning, piercing, or slashing, whichever works best.' }),
  s('vitality-lash', 'Vitality Lash', 0, 'd', { traits: `vitality ${M}`, target: { kind: 'creature', range: 30, who: 'foe', undeadOnly: true }, defense: 'fort', damage: [{ dice: '2d6', type: 'vitality' }], fx: ['beam', '#ffd76a'], desc: 'Undead only. 2d6 vitality, half on a Fortitude save. Enfeebled 1 on a critical failure.' }),
  s('void-warp', 'Void Warp', 0, 'ado', { traits: `void ${M}`, target: { kind: 'creature', range: 30, who: 'foe', livingOnly: true }, defense: 'fort', damage: [{ dice: '2d4', type: 'void' }], fx: ['strike', '#7a4fd0'], desc: 'Living creatures only. 2d4 void, half on a Fortitude save. Enfeebled 1 on a critical failure.' }),

  s('acidic-burst', 'Acidic Burst', 1, 'a', { traits: `acid ${M}`, target: { kind: 'emanation', radius: 5 }, defense: 'ref', damage: [{ dice: '2d6', type: 'acid' }], fx: ['aura', '#9bd13c'], desc: 'Acid bursts from you in all directions, friends included. 2d6 acid, half on a Reflex save.' }),
  s('bane', 'Bane', 1, 'do', { traits: `aura mental ${M}`, target: { kind: 'emanation', radius: 10 }, defense: 'will', fx: ['aura', '#a03a6a'], desc: 'Foes in your 10-foot aura take −1 status to attacks on a failed Will save. Lasts 10 rounds. Sustain once per later turn to add 10 feet and make unaffected foes save again.' }),
  s('bless', 'Bless', 1, 'do', { traits: `aura mental ${M}`, target: { kind: 'emanation', radius: 15 }, beneficial: true, fx: ['aura', '#ffe39a'], desc: 'You and allies in your 15-foot aura gain +1 status to attacks. Lasts 10 rounds. Sustain once per later turn to add 10 feet.' }),
  s('breathe-fire', 'Breathe Fire', 1, 'a', { traits: `fire ${M}`, target: cone(15), defense: 'ref', damage: [{ dice: '2d6', type: 'fire' }], fx: ['cone', '#ff7a2a'], desc: 'A 15-foot cone of flame. 2d6 fire, half on a Reflex save.' }),
  s('chilling-spray', 'Chilling Spray', 1, 'a', { traits: `cold ${M}`, target: cone(15), defense: 'ref', damage: [{ dice: '2d4', type: 'cold' }], fx: ['cone', '#bfefff'], desc: 'A 15-foot cone of ice. 2d4 cold, half on a Reflex save, and −5 or −10 feet of Speed for 2 rounds on a failure.' }),
  s('command', 'Command', 1, 'ado', { traits: `auditory linguistic mental ${M}`, defense: 'will', fx: ['strike', '#e9d18a'], forms: [{ actions: 2, target: foe(30), label: 'Flee' }, { actions: 2, target: foe(30), label: 'Grovel' }], desc: 'On a failed Will save the target spends the first action of its next turn fleeing or dropping prone. On a critical failure it loses the whole turn to it.' }),
  s('concordant-choir', 'Concordant Choir', 1, 'do', { traits: 'concentrate sonic', defense: 'fort', damage: [{ dice: '2d4', type: 'sonic' }], fx: ['burst', '#e6b8ff'], forms: [{ actions: 1, target: foe(30) }, { actions: 2, target: { kind: 'burst', range: 30, radius: 10 } }, { actions: 3, target: { kind: 'emanation', radius: 30 } }], desc: '1 action: 1d4 sonic to one foe. 2 actions: 2d4 in a 10-foot burst. 3 actions: 2d4 to everything within 30 feet. Basic Fortitude.' }),
  s('dizzying-colors', 'Dizzying Colors', 1, 'ao', { traits: `illusion incapacitation visual ${M}`, target: cone(15), defense: 'will', fx: ['cone', '#ff8ad8'], desc: 'Flash a 15-foot cone. A successful Will save still dazzles for a round. Failure blinds and costs one action. Critical failure costs the whole turn.' }),
  s('enfeeble', 'Enfeeble', 1, 'ado', { traits: M, target: foe(30), defense: 'fort', fx: ['strike', '#8a7a9a'], desc: 'Fortitude save. Enfeebled 1 for a round, enfeebled 2 for the encounter on a failure, enfeebled 3 on a critical failure.' }),
  s('fear', 'Fear', 1, 'ado', { traits: `emotion fear mental ${M}`, target: foe(30), defense: 'will', fx: ['strike', '#5b3a8c'], desc: 'Will save. Frightened 1 on a success, 2 on a failure, 3 and fleeing on a critical failure.' }),
  s('force-barrage', 'Force Barrage', 1, 'ao', { traits: `force ${M}`, damage: [{ dice: '1d4+1', type: 'force' }], fx: ['bolt', '#8fb4ff'], forms: [{ actions: 1, target: foe(120) }, { actions: 2, target: foe(120, 2) }, { actions: 3, target: foe(120, 3) }], desc: 'One shard per action, each 1d4+1 force. Never misses a clear target. Split the shards among foes you can see.' }),
  s('grease', 'Grease', 1, 'a', { traits: M, target: { kind: 'burst', range: 30, radius: 5 }, defense: 'ref', fx: ['burst', '#a79a5a'], desc: 'Slicks a 10-foot square. Creatures there save or fall prone, and again when they move onto it. One spark and it burns.' }),
  s('harm', 'Harm', 1, 'd', { traits: 'manipulate void', defense: 'fort', damage: [{ dice: '1d8', type: 'void' }], fx: ['beam', '#7a4fd0'], forms: [{ actions: 1, target: { kind: 'creature', range: 5, who: 'foe', livingOnly: true } }, { actions: 2, target: { kind: 'creature', range: 30, who: 'foe', livingOnly: true } }, { actions: 3, target: { kind: 'emanation', radius: 30 } }], desc: 'Deal 1d8 void to the living or heal undead. Touch for 1 action, or reach 30 feet for 2 (+8 HP to healing only). For 3 actions, hit everyone within 30 feet except yourself, including friends.' }),
  s('heal', 'Heal', 1, 'd', { traits: 'healing manipulate vitality', defense: 'fort', beneficial: true, fx: ['beam', '#ffe9a0'], forms: [{ actions: 1, target: { kind: 'creature', range: 5, who: 'any' } }, { actions: 2, target: { kind: 'creature', range: 30, who: 'any' } }, { actions: 3, target: { kind: 'emanation', radius: 30 } }], desc: 'Restore 1d8 HP to the living or burn undead. Touch for 1 action, or reach 30 feet for 2 (+8 HP to healing only). For 3 actions, affect everyone within 30 feet, including foes.' }),
  s('infuse-vitality', 'Infuse Vitality', 1, 'd', { traits: `vitality ${M}`, beneficial: true, fx: ['touch', '#ffd76a'], forms: [{ actions: 1, target: ally(30, 1) }, { actions: 2, target: ally(30, 2) }, { actions: 3, target: ally(30, 3) }], desc: 'One target per action. Their Strikes deal +1d4 vitality to undead for the encounter.' }),
  s('mystic-armor', 'Mystic Armor', 1, 'ado', { traits: M, beneficial: true, fx: ['touch', '#9fc7ff'], desc: '+1 item bonus to AC if you’re unarmored, for the encounter.' }),
  s('phantom-pain', 'Phantom Pain', 1, 'o', { traits: `illusion mental nonlethal ${M}`, target: foe(30), defense: 'will', damage: [{ dice: '2d4', type: 'mental' }], fx: ['strike', '#c04a6a'], desc: '2d4 mental. A failed Will save adds 1d4 persistent mental and sickened 1 (2 on a critical failure). Recovering from sickened ends the damage.' }),
  s('runic-weapon', 'Runic Weapon', 1, 'ado', { traits: M, target: ally(5), beneficial: true, fx: ['touch', '#ffb84a'], desc: runicText(1) }),
  s('sleep', 'Sleep', 1, 'ao', { traits: `incapacitation mental sleep ${M}`, target: { kind: 'burst', range: 30, radius: 5 }, defense: 'will', fx: ['burst', '#8a8ad8'], desc: 'A 5-foot burst. Creatures that fail a Will save fall unconscious until hurt or until they notice the noise.' }),
  s('soothe', 'Soothe', 1, 'o', { traits: `emotion healing mental ${M}`, target: ally(30), beneficial: true, fx: ['beam', '#a8e6b0'], desc: 'Restore 1d10+4 HP and grant +2 status to saves against mental effects.' }),
  s('sure-strike', 'Sure Strike', 1, 'ao', { traits: 'concentrate fortune', actions: 1, beneficial: true, fx: ['touch', '#fff0b8'], desc: 'Roll your next Strike or spell attack this turn twice. Keep the higher roll. Ignore circumstance penalties, concealment and hidden flat checks. Once per encounter.' }),
  s('thunderstrike', 'Thunderstrike', 1, 'a', { traits: `electricity sonic ${M}`, target: foe(120), defense: 'ref', damage: [{ dice: '1d12', type: 'electricity' }, { dice: '1d4', type: 'sonic' }], fx: ['strike', '#8fd0ff'], desc: '1d12 electricity and 1d4 sonic, half on a Reflex save. Metal-clad foes save at −1 and are clumsy 1 for a round.' }),

  s('courageous-anthem', 'Courageous Anthem', 0, '', { traits: 'composition concentrate emotion mental', actions: 1, target: { kind: 'emanation', radius: 60 }, beneficial: true, fx: ['aura', '#ffcf5a'], desc: 'You and allies within 60 feet gain +1 status to attack rolls, damage, and saves against fear until your next turn.' }),
  s('lingering-composition', 'Lingering Composition', 1, '', { traits: 'concentrate', focus: true, forms: [{ actions: 0, target: self }], beneficial: true, fx: ['touch', '#ffcf5a'], desc: 'Free action before your anthem. Performance check: it lasts 3 rounds on a success, 4 on a critical success. A failure refunds the Focus Point.' }),
  s('force-bolt', 'Force Bolt', 1, '', { traits: 'force manipulate', focus: true, actions: 1, target: foe(30), damage: [{ dice: '1d4+1', type: 'force' }], fx: ['bolt', '#8fb4ff'], desc: '1d4+1 force. Never misses a clear target.' }),
  s('charming-push', 'Charming Push', 1, '', { traits: 'concentrate incapacitation mental', focus: true, actions: 1, target: foe(30), defense: 'will', fx: ['strike', '#ff9ac8'], desc: 'Will save. The target takes −1 against you, can’t attack you at all on a failure, and is stunned 1 on a critical failure.' }),
  s('hand-of-the-apprentice', 'Hand of the Apprentice', 1, '', { traits: 'attack manipulate', focus: true, actions: 1, target: foe(500), defense: 'ac', fx: ['bolt', '#cfd6e6'], desc: 'Hurl your melee weapon with a spell attack, adding Intelligence to damage. It flies back to your hand.' }),
  s('healers-blessing', 'Healer’s Blessing', 1, '', { traits: 'concentrate', focus: true, actions: 1, target: ally(30), beneficial: true, fx: ['touch', '#a8e6b0'], desc: 'For the encounter, the target regains 2 more HP from each Heal.' }),
  s('fire-ray', 'Fire Ray', 1, '', { traits: 'attack concentrate fire manipulate', focus: true, target: foe(60), defense: 'ac', damage: [{ dice: '2d6', type: 'fire' }], fx: ['beam', '#ff7a2a'], desc: fireRayText(1) }),
  s('weapon-surge', 'Weapon Surge', 1, '', { traits: 'manipulate sanctified', focus: true, actions: 1, beneficial: true, fx: ['touch', '#ffe39a'], desc: surgeText(1) }),
  s('moonbeam', 'Moonbeam', 1, '', { traits: 'attack concentrate fire light manipulate', focus: true, target: foe(120), defense: 'ac', damage: [{ dice: '2d6', type: 'fire' }], fx: ['beam', '#dfe8ff'], desc: 'Spell attack for 2d6 fire. The target is dazzled for a round, or for the encounter on a critical hit.' }),
].map((x) => [x.id, x]));

export function spellText(spell: Spell, level: number, feats?: ReadonlySet<string>, rules?: Encounter['rules']) {
  if (rules && !rules.sureStrike && spell.id === 'sure-strike') return 'Roll your next attack this turn twice and use the better result. Ignores concealment. Once per encounter.';
  if (rules && !rules.auras) {
    if (spell.id === 'bless') return 'You and allies within 15 feet of you gain +1 status to attack rolls for the encounter.';
    if (spell.id === 'bane') return 'Enemies within 10 feet that fail a Will save take −1 status to attack rolls for the encounter while they stay near you.';
  }
  if (spell.id === 'guidance' && rules && !rules.guidance)
    return '+1 status on the next attack, save, Seek or skill check before your next turn. Once per target per encounter.';
  if (spell.id === 'runic-weapon') return rules && !rules.runicWeapon
    ? 'The target’s weapons gain +1 to hit and one extra damage die for the encounter.'
    : runicText(level);
  if (spell.id === 'weapon-surge') return rules && !rules.weaponSurge
    ? 'Your next weapon Strike before your next turn gains +1 status to hit and +1d6 spirit damage.'
    : surgeText(level);
  if (spell.id === 'fire-ray') return rules && !rules.fireRay
    ? `Spell attack for ${heightenedDice(level, '2d6')} fire. Unless you critically fail, the target takes 1d6 fire if it ends its next turn in the same square.`
    : fireRayText(level, feats);
  if (spell.id === 'shield') {
    const hardness = rules && !rules.spellShield ? 5 : shieldHardness(level);
    return spell.desc.replace('Hardness 5', 'Hardness ' + hardness);
  }
  if (spell.id === 'force-bolt') {
    const dice = rules && !rules.barrage ? heightenedDice(level, '1d4+1') : forceBoltDice(level);
    return spell.desc.replace('1d4+1', dice);
  }
  if (spell.id === 'force-barrage') {
    if (rules && !rules.barrage) return spell.desc.replace('1d4+1', legacyShard(level));
    return spell.desc.replace('One shard', shardLabel(shardsPerAction(level)));
  }
  if (spell.id === 'light') {
    if (rules && !rules.lightOrbs) return 'An orb follows the target and sheds bright light in a 20-foot radius for the encounter.';
    return lightText(level);
  }
  const roll = spell.damage?.[0]?.dice;
  if (spell.traits.includes('incapacitation')) {
    const rank = rules && !rules.incapacitation ? 1 : spellRank(level);
    const desc = spell.id === 'sleep' && (!rules || rules.sleep)
      ? '5-foot burst, including allies and you. Will success gives −1 Perception for a round. ' +
        (rank >= 4 ? 'Failure drops them prone, asleep through noise for one turn (ten on a critical failure).'
          : 'Failure puts them to sleep standing up. Noise can wake them each turn.')
      : spell.desc;
    return `${desc} Incapacitation · Rank ${rank}. Level ${2 * rank + 1} and up improve their save by one degree.`;
  }
  if (isChannel(spell.id)) {
    const { dice, bonus } = channelPower(spell.id, level, feats, !rules || !!rules.channels);
    return spell.desc.replace('1d8', dice).replace('+8', '+' + bonus);
  }
  if (spell.id === 'phantom-pain') return spell.desc.replace(/\d+d4/g, dice => heightenedDice(level, dice, spell.rank));
  if (!spell.once || !roll) return spell.desc;
  const dice = heightenedDice(level, roll, spell.rank);
  if (spell.id === 'gravity-well' && feats?.has('still-point')) {
    return `A 10-foot burst deals ${dice} force to foes only. A Reflex save halves damage. On a failure, pull them 10 feet toward the center and knock them prone.`;
  }
  const text = spell.desc.replace(roll, dice);
  if (spell.id === 'dawn-bell' && feats?.has('morning-call')) return text + ' Ends persistent damage and lifts friends to their feet unless held.';
  if (spell.id === 'miss-a-beat' && feats?.has('counterpoint')) return text + ' Starts Courageous Anthem for two rounds.';
  return text;
}

export const spellsFor = (trad: Tradition, rank: 0 | 1) => Object.values(SPELLS).filter((x) => x.rank === rank && !x.focus && x.traditions.includes(trad));
