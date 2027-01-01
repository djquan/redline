import type { Ability, Rank, Save, Skill } from '../core';
import type { ArmorCategory, WeaponCategory } from './gear';
import type { Tradition } from './spells';
import { shapes } from '../spellshape';

export interface Option { id: string; name: string; desc: string; /** Shown honestly in the builder when an option has no effect in this build. */ narrative?: true }

export interface Ancestry extends Option {
  hp: number; speed: number; size: 'small' | 'medium'; boosts: Ability[]; free: number; flaw?: Ability; vision: 'normal' | 'low-light' | 'darkvision';
  heritages: Option[]; feats: Option[];
}

const o = (id: string, name: string, desc: string, narrative?: true): Option => (narrative ? { id, name, desc, narrative } : { id, name, desc });

export const ANCESTRIES: Record<string, Ancestry> = {
  human: {
    id: 'human', name: 'Human', hp: 8, speed: 25, size: 'medium', boosts: [], free: 2, vision: 'normal',
    desc: 'Restless, adaptable, and everywhere. Humans get an extra class or general feat, which is the most flexible start in the game.',
    heritages: [o('skilled-human', 'Skilled Human', 'You’re trained in one more skill.'), o('versatile-human', 'Versatile Human', 'You gain a general feat.')],
    feats: [o('natural-ambition', 'Natural Ambition', 'Gain a 1st-level feat from your class.'), o('general-training', 'General Training', 'Gain a 1st-level general feat.'),
      o('haughty-obstinacy', 'Haughty Obstinacy', 'Successful saves against effects that would control your actions become critical successes.')],
  },
  elf: {
    id: 'elf', name: 'Elf', hp: 6, speed: 30, size: 'medium', boosts: ['dex', 'int'], free: 1, flaw: 'con', vision: 'low-light',
    desc: 'Long-lived, quick, and a little brittle. The fastest ancestry, with low-light vision.',
    heritages: [o('cavern-elf', 'Cavern Elf', 'You gain darkvision.'), o('whisper-elf', 'Whisper Elf', 'The flat check to hit concealed targets drops from 5 to 3, and hidden targets from 11 to 9.')],
    feats: [o('nimble-elf', 'Nimble Elf', '+5 feet of Speed.'), o('elven-weapon-familiarity', 'Elven Weapon Familiarity', 'You treat bows and rapiers as simple weapons.'),
      o('forlorn', 'Forlorn', '+1 to saves against emotion effects, and successes become critical successes.'), o('otherworldly-magic', 'Otherworldly Magic', 'You can cast Electric Arc as an innate cantrip, using Charisma.')],
  },
  dwarf: {
    id: 'dwarf', name: 'Dwarf', hp: 10, speed: 20, size: 'medium', boosts: ['con', 'wis'], free: 1, flaw: 'cha', vision: 'darkvision',
    desc: 'Tough, patient, and slow. Lots of Hit Points, darkvision, and short legs.',
    heritages: [o('rock-dwarf', 'Rock Dwarf', '+2 to your defenses against being shoved or tripped.'), o('strong-blooded-dwarf', 'Strong-Blooded Dwarf', 'Poison resistance equal to half your level, minimum 1.'),
      o('ancient-blooded-dwarf', 'Ancient-Blooded Dwarf', 'Before rolling a save against magic, spend your reaction for +1 to that save and other saves against magic this turn.')],
    feats: [o('dwarven-doughtiness', 'Dwarven Doughtiness', 'Your frightened condition drops by 2 each turn, not 1.'), o('dwarven-weapon-familiarity', 'Dwarven Weapon Familiarity', 'You treat battle axes and warhammers as simple weapons.'),
      o('mountain-strategy', 'Mountain Strategy', '+1 damage with Strikes against giants, goblins, and orcs.'), o('rock-runner', 'Rock Runner', 'Rubble doesn’t slow you down.')],
  },
  halfling: {
    id: 'halfling', name: 'Halfling', hp: 6, speed: 25, size: 'small', boosts: ['dex', 'wis'], free: 1, flaw: 'str', vision: 'low-light',
    desc: 'Small, steady, and suspiciously lucky.',
    heritages: [o('gutsy-halfling', 'Gutsy Halfling', 'Successful saves against emotion effects become critical successes.'), o('wildwood-halfling', 'Wildwood Halfling', 'Undergrowth doesn’t slow you down.')],
    feats: [o('halfling-luck', 'Halfling Luck', 'Once per encounter, reroll a saving throw you just failed.'), o('unfettered-halfling', 'Unfettered Halfling', 'Your Escape successes become critical successes. Foes who fail to Grapple you critically fail instead.')],
  },
  goblin: {
    id: 'goblin', name: 'Goblin', hp: 6, speed: 25, size: 'small', boosts: ['dex', 'cha'], free: 1, flaw: 'wis', vision: 'darkvision',
    desc: 'Fast, loud, and fond of fire. Charming in a way that insurers dislike.',
    heritages: [o('charhide-goblin', 'Charhide Goblin', 'Fire resistance equal to half your level, minimum 1. A DC 10 flat check ends persistent fire.'), o('unbreakable-goblin', 'Unbreakable Goblin', '10 Hit Points from ancestry, not 6.'),
      o('razortooth-goblin', 'Razortooth Goblin', 'A jaws attack that deals 1d6 piercing (finesse).')],
    feats: [o('burn-it', 'Burn It!', '+1 damage with fire spells and bombs, and +1 persistent fire damage.'), o('goblin-weapon-familiarity', 'Goblin Weapon Familiarity', 'You can buy dogslicers and horsechoppers, and treat them as simple weapons.')],
  },
  orc: {
    id: 'orc', name: 'Orc', hp: 10, speed: 25, size: 'medium', boosts: [], free: 2, vision: 'darkvision',
    desc: 'Built to survive things that should not be survivable.',
    heritages: [o('hold-scarred-orc', 'Hold-Scarred Orc', '12 Hit Points from ancestry, not 10, and the Diehard feat.'), o('battle-ready-orc', 'Battle-Ready Orc', 'Trained in Intimidation, with the Intimidating Glare feat.')],
    feats: [o('orc-ferocity', 'Orc Ferocity', 'Once per encounter, stay at 1 HP when you would drop to 0.'), o('orc-weapon-familiarity', 'Orc Weapon Familiarity', 'You treat greataxes as simple weapons.'),
      o('tusks', 'Tusks', 'A tusk attack that deals 1d6 piercing (finesse).'), o('iron-fists', 'Iron Fists', 'Your fists gain the shove trait and hit to harm.')],
  },
};

export interface Background extends Option { boosts: [Ability, Ability]; skill: Skill; lore: string; feat: Option }
const bg = (id: string, name: string, desc: string, boosts: [Ability, Ability], skill: Skill, lore: string, feat: Option): Background => ({ id, name, desc, boosts, skill, lore, feat });
export const BACKGROUNDS: Record<string, Background> = Object.fromEntries([
  bg('acolyte', 'Acolyte', 'You swept a temple floor until you noticed someone was listening.', ['int', 'wis'], 'religion', 'Scribing', o('student-of-the-canon', 'Student of the Canon', 'You rarely misremember a doctrine.', true)),
  bg('acrobat', 'Acrobat', 'You earned your supper upside down.', ['str', 'dex'], 'acrobatics', 'Circus', o('steady-balance', 'Steady Balance', 'You keep your feet on ledges and beams.', true)),
  bg('criminal', 'Criminal', 'You know which windows aren’t latched.', ['dex', 'int'], 'stealth', 'Underworld', o('experienced-smuggler', 'Experienced Smuggler', 'Small hidden things stay hidden.', true)),
  bg('entertainer', 'Entertainer', 'Every room is a stage, including this one.', ['dex', 'cha'], 'performance', 'Theater', o('fascinating-performance', 'Fascinating Performance', 'You can hold a crowd’s attention.', true)),
  bg('farmhand', 'Farmhand', 'You have lifted calves, and then cows.', ['con', 'wis'], 'athletics', 'Farming', o('assurance-athletics', 'Assurance (Athletics)', 'You can take a flat result on Athletics.', true)),
  bg('field-medic', 'Field Medic', 'You learned anatomy in a hurry.', ['con', 'wis'], 'medicine', 'Warfare', o('battle-medicine', 'Battle Medicine', 'Heal yourself or an adjacent friend for 2d8 HP (DC 15). Experts can try DC 20 for 10 more HP. One action, one attempt each per fight.')),
  bg('gladiator', 'Gladiator', 'You fought for applause and mostly got it.', ['str', 'cha'], 'performance', 'Gladiatorial', o('impressive-performance', 'Impressive Performance', 'Strangers warm to you after a show.', true)),
  bg('guard', 'Guard', 'You have told a great many people to move along.', ['str', 'cha'], 'intimidation', 'Legal', o('quick-coercion', 'Quick Coercion', 'You lean on people efficiently.', true)),
  bg('hunter', 'Hunter', 'You can sit still longer than most people can bear.', ['dex', 'wis'], 'survival', 'Tanning', o('survey-wildlife', 'Survey Wildlife', 'You read tracks and droppings like a gossip column.', true)),
  bg('noble', 'Noble', 'You were raised to give orders, and to spot who won’t take them.', ['int', 'cha'], 'society', 'Heraldry', o('courtly-graces', 'Courtly Graces', 'You pass in high company.', true)),
  bg('scholar', 'Scholar', 'You came out of the archive to check a footnote.', ['int', 'wis'], 'arcana', 'Academia', o('dubious-knowledge', 'Dubious Knowledge', 'You are often right, among other things.', true)),
  bg('street-urchin', 'Street Urchin', 'The city raised you, badly.', ['dex', 'con'], 'thievery', 'City', o('pickpocket', 'Pickpocket', 'Your hands are lighter than other people’s purses.', true)),
  bg('warrior', 'Warrior', 'You held a line once, and people still bring it up.', ['str', 'con'], 'intimidation', 'Warfare', o('intimidating-glare', 'Intimidating Glare', 'You can Demoralize without a shared language.')),
].map((x) => [x.id, x]));

export const GENERAL_FEATS: Option[] = [
  o('toughness', 'Toughness', '+1 HP per level, and recovery checks are 1 easier.'), o('fleet', 'Fleet', '+5 feet of Speed.'),
  o('incredible-initiative', 'Incredible Initiative', '+2 to initiative.'), o('shield-block', 'Shield Block', 'Reaction: block physical attack damage up to your raised shield’s Hardness. You and the shield both take the rest.'),
  o('diehard', 'Diehard', 'You die at dying 5, not dying 4.'), o('armor-proficiency', 'Armor Proficiency', 'Trained in the next armor category.'),
  o('weapon-proficiency', 'Weapon Proficiency', 'Trained in martial weapons.'),
  o('canny-fort', 'Canny Acumen (Fortitude)', 'Expert in Fortitude saves.'), o('canny-ref', 'Canny Acumen (Reflex)', 'Expert in Reflex saves.'), o('canny-will', 'Canny Acumen (Will)', 'Expert in Will saves.'),
];

export interface ClassFeat extends Option { needs?: string; needsSkill?: Skill }
export interface Subclass extends Option { skills?: Skill[]; keyAbility?: Ability; grants?: string[]; spells?: string[]; focus?: string[] }
export interface ClassDef extends Option {
  hp: number; keys: Ability[]; perception: Rank; saves: Record<Save, Rank>; weapons: Record<WeaponCategory, Rank>; armor: Record<ArmorCategory, Rank>;
  skills: Skill[]; freeSkills: number; caster?: { tradition: Tradition; ability: Ability; cantrips: number; slots: number; kind: 'prepared' | 'spontaneous' };
  subclassLabel: string; subclasses: Subclass[]; feats: ClassFeat[]; featAtFirst: boolean; features: Option[];
  second?: { label: string; options: Option[] };
}

const weapons = (unarmed: Rank, simple: Rank, martial: Rank, advanced: Rank = 0) => ({ unarmed, simple, martial, advanced });
const armor = (light: Rank, medium: Rank, heavy: Rank) => ({ unarmored: 1 as Rank, light, medium, heavy });
const f = (id: string, name: string, desc: string, extra: Partial<ClassFeat> = {}): ClassFeat => ({ id, name, desc, ...extra });
const SUDDEN_CHARGE = f('sudden-charge', 'Sudden Charge', '2 actions: Stride twice, then make a melee Strike.');
const NIMBLE_DODGE = f('nimble-dodge', 'Nimble Dodge', 'Reaction: +2 circumstance bonus to AC against one attack from someone you can see, including a spell attack.');
const TUMBLE_BEHIND = f('tumble-behind', 'Tumble Behind', 'After you Tumble Through a foe’s space, it’s off-guard to your next attack.');
const REACH_SPELL = f(shapes.reach.feat, shapes.reach.name, 'Spend 1 action. ' + shapes.reach.desc);
const WIDEN_SPELL = f(shapes.widen.feat, shapes.widen.name, 'Spend 1 action. ' + shapes.widen.desc);

export const CLASSES: Record<string, ClassDef> = {
  fighter: {
    id: 'fighter', name: 'Fighter', hp: 10, keys: ['str', 'dex'], perception: 2, saves: { fort: 2, ref: 2, will: 1 }, weapons: weapons(2, 2, 2, 1), armor: armor(1, 1, 1),
    skills: [], freeSkills: 3, subclassLabel: 'Trained skill', subclasses: [{ ...o('fighter-acrobatics', 'Acrobatics', 'Start trained in Acrobatics.'), skills: ['acrobatics'] }, { ...o('fighter-athletics', 'Athletics', 'Start trained in Athletics.'), skills: ['athletics'] }],
    desc: 'The best with weapons, full stop. Fighters hit more often than anyone else and punish enemies who move carelessly.', featAtFirst: true,
    features: [o('reactive-strike', 'Reactive Strike', 'Reaction: Strike a foe in reach that moves, casts with its hands, or shoots.'), o('shield-block', 'Shield Block', 'Reaction: block physical attack damage up to your raised shield’s Hardness. You and the shield both take the rest.')],
    feats: [SUDDEN_CHARGE, f('vicious-swing', 'Vicious Swing', '2 actions: a melee Strike with an extra weapon die. Counts as two attacks.'),
      f('double-slice', 'Double Slice', '2 actions: Strike once with each of two weapons at the same attack penalty.'), f('exacting-strike', 'Exacting Strike', 'A follow-up Strike that doesn’t raise your attack penalty if it misses.'),
      f('snagging-strike', 'Snagging Strike', 'With a hand free, a Strike that leaves the target off-guard until your next turn.'), f('point-blank-stance', 'Point Blank Stance', 'Ignore the longbow’s −2 volley penalty. Other ranged weapons gain +2 circumstance damage in the first range increment.'), f('reactive-shield', 'Reactive Shield', 'Reaction: raise your shield to turn a melee hit into a miss or a critical hit into a hit.')],
  },
  rogue: {
    id: 'rogue', name: 'Rogue', hp: 8, keys: ['dex'], perception: 2, saves: { fort: 1, ref: 2, will: 2 }, weapons: weapons(1, 1, 1), armor: armor(1, 0, 0),
    skills: ['stealth'], freeSkills: 7, subclassLabel: 'Racket', featAtFirst: true,
    desc: 'Skilled, slippery, and lethal to anyone looking the wrong way. Flank or feint, then collect.',
    subclasses: [
      { ...o('thief', 'Thief', 'Add Dexterity to damage with finesse melee weapons.'), skills: ['thievery'] },
      { ...o('ruffian', 'Ruffian', 'Sneak attack with heavier weapons, wear medium armor, and use Strength as your key attribute if you like.'), skills: ['intimidation'], keyAbility: 'str' },
      { ...o('scoundrel', 'Scoundrel', 'Feints last longer. With an agile or finesse melee weapon, Step free immediately after a Feint. You can use Charisma as your key attribute.'), skills: ['deception', 'diplomacy'], keyAbility: 'cha' }],
    features: [o('sneak-attack', 'Sneak Attack', '+1d6 precision damage to off-guard foes with agile, finesse, or ranged attacks.'), o('surprise-attack', 'Surprise Attack', 'In round one, foes that haven’t acted yet are off-guard to you.')],
    feats: [NIMBLE_DODGE, f('twin-feint', 'Twin Feint', '2 actions: Strike with each of two weapons. The target is off-guard to the second.'),
      f('youre-next', 'You’re Next', 'Reaction: when you drop a foe, Demoralize another at +2.', { needsSkill: 'intimidation' }), TUMBLE_BEHIND],
  },
  cleric: {
    id: 'cleric', name: 'Cleric', hp: 8, keys: ['wis'], perception: 1, saves: { fort: 1, ref: 1, will: 2 }, weapons: weapons(1, 1, 0), armor: armor(0, 0, 0),
    skills: ['religion'], freeSkills: 2, caster: { tradition: 'divine', ability: 'wis', cantrips: 5, slots: 2, kind: 'prepared' }, subclassLabel: 'Doctrine', featAtFirst: false,
    desc: 'A god’s hands in the world. Four free Heal or Harm spells a day, on top of everything else.',
    subclasses: [o('cloistered', 'Cloistered Cleric', 'You gain your deity’s domain spell, powered by a Focus Point.'), { ...o('warpriest', 'Warpriest', 'Trained in light and medium armor, expert in Fortitude, and you gain Shield Block. A simple favored weapon deals bigger dice.'), grants: ['shield-block'] }],
    features: [o('divine-font', 'Divine Font', 'Four extra Heal or Harm spells each day, set by your deity and your choice.')],
    feats: [f('healing-hands', 'Healing Hands', 'Your Heal spells roll d10s.', { needs: 'font-heal' }), f('harming-hands', 'Harming Hands', 'Your Harm spells roll d10s.', { needs: 'font-harm' }), REACH_SPELL],
  },
  wizard: {
    id: 'wizard', name: 'Wizard', hp: 6, keys: ['int'], perception: 1, saves: { fort: 1, ref: 1, will: 2 }, weapons: weapons(1, 1, 0), armor: armor(0, 0, 0),
    skills: ['arcana'], freeSkills: 2, caster: { tradition: 'arcane', ability: 'int', cantrips: 5, slots: 2, kind: 'prepared' }, subclassLabel: 'Arcane school', featAtFirst: false,
    desc: 'Fragile and terrifying. The widest spell list, one spell cast twice each day, and no business being near the front.',
    subclasses: [
      { ...o('battle-magic', 'School of Battle Magic', 'An extra Force Barrage each day, and the Force Bolt focus spell.'), spells: ['force-barrage'], focus: ['force-bolt'] },
      { ...o('mentalism', 'School of Mentalism', 'An extra Dizzying Colors each day, and the Charming Push focus spell.'), spells: ['dizzying-colors'], focus: ['charming-push'] },
      { ...o('unified', 'School of Unified Theory', 'No curriculum spell, but a bonus wizard feat and the Hand of the Apprentice focus spell.'), focus: ['hand-of-the-apprentice'] }],
    second: { label: 'Arcane thesis', options: [o('experimental-spellshaping', 'Experimental Spellshaping', REACH_SPELL.name + '. ' + REACH_SPELL.desc), o('spell-blending', 'Spell Blending', 'Two more cantrips, which never run out, for one less prepared spell each day.')] },
    features: [o('drain-bonded-item', 'Drain Bonded Item', 'Once a day, free action: recover a spell you already cast.')],
    feats: [REACH_SPELL, WIDEN_SPELL],
  },
  ranger: {
    id: 'ranger', name: 'Ranger', hp: 10, keys: ['str', 'dex'], perception: 2, saves: { fort: 2, ref: 2, will: 1 }, weapons: weapons(1, 1, 1), armor: armor(1, 1, 0),
    skills: ['survival'], freeSkills: 4, subclassLabel: 'Hunter’s edge', featAtFirst: true,
    desc: 'Pick one target and make it regret being picked.',
    subclasses: [o('flurry', 'Flurry', 'Your attack penalty against your prey is −3/−6, or −2/−4 with agile weapons.'), o('precision', 'Precision', 'Your first hit each round against your prey deals +1d8 precision damage.'), o('outwit', 'Outwit', '+1 AC against your prey and +2 to Deception, Intimidation, Stealth and Recall Knowledge against it.')],
    features: [o('hunt-prey', 'Hunt Prey', 'Designate your prey for 1 action. You get +2 to Seek it and ignore the −2 for shots and throws in your second range increment.')],
    feats: [f('twin-takedown', 'Twin Takedown', '1 action: Strike your prey once with each of two weapons.'), f('hunted-shot', 'Hunted Shot', '1 action: shoot your prey twice with a bow.'), f('monster-hunter', 'Monster Hunter', 'The first time you Hunt each foe, roll to learn its weakest save. A critical success gives you and each ally +1 on your next attack roll against that foe.')],
  },
  bard: {
    id: 'bard', name: 'Bard', hp: 8, keys: ['cha'], perception: 2, saves: { fort: 1, ref: 1, will: 2 }, weapons: weapons(1, 1, 1), armor: armor(1, 0, 0),
    skills: ['occultism', 'performance'], freeSkills: 4, caster: { tradition: 'occult', ability: 'cha', cantrips: 5, slots: 2, kind: 'spontaneous' }, subclassLabel: 'Muse', featAtFirst: false,
    desc: 'Makes everyone else better at their jobs, loudly.',
    subclasses: [
      { ...o('maestro', 'Maestro', 'Lingering Composition keeps your anthem going. You also know Soothe.'), grants: ['lingering-composition'], spells: ['soothe'], focus: ['lingering-composition'] },
      { ...o('warrior-muse', 'Warrior', 'Damaging a foe with a Strike extends your anthem by a round. You also know Fear.'), grants: ['martial-performance'], spells: ['fear'] },
      { ...o('enigma', 'Enigma', 'You know a little about everything. You also know Sure Strike.'), grants: ['bardic-lore'], spells: ['sure-strike'] }],
    features: [o('courageous-anthem', 'Courageous Anthem', '1 action: +1 to attacks, damage, and saves against fear for the whole party.')],
    feats: [REACH_SPELL, f('well-versed', 'Well-Versed', '+1 to saves against auditory, illusion, linguistic, sonic, and visual effects.')],
  },
  courier: {
    id: 'courier', name: 'Courier', hp: 8, keys: ['dex', 'str'], perception: 2, saves: { fort: 2, ref: 2, will: 1 }, weapons: weapons(1, 1, 1), armor: armor(1, 0, 0),
    skills: ['acrobatics'], freeSkills: 5, subclassLabel: 'Route', featAtFirst: true,
    desc: 'Run a message through a fight. Build Momentum, then hit harder or hand the bonus to a friend.',
    subclasses: [
      { ...o('back-streets', 'Back Streets', 'Two squares in one move earn +1d6 damage. Start trained in Stealth.'), skills: ['stealth'] },
      { ...o('post-road', 'Post Road', 'Three squares in one move earn +1d8 damage. Start trained in Athletics.'), skills: ['athletics'] },
    ],
    features: [
      o('running-start', 'Running Start', 'Once per turn, run far enough in one move to earn Momentum. Your next Strike that hits this turn spends it for extra damage.'),
      o('relay', 'Relay', 'For free, give your Momentum to an adjacent ally instead. It lasts through the end of their next turn.'),
    ],
    feats: [
      f('emergency-parcel', 'Emergency Parcel', 'Once a fight, spend one action and Momentum to heal yourself or an adjacent friend for 1d8 plus your level.'),
      NIMBLE_DODGE,
      SUDDEN_CHARGE,
      TUMBLE_BEHIND,
    ],
  },
};

export interface Deity extends Option { fonts: ('heal' | 'harm')[]; weapon: string; domains: { id: string; name: string; spell: string }[] }
const DOMAINS = {
  healing: { id: 'healing', name: 'Healing', spell: 'healers-blessing' }, fire: { id: 'fire', name: 'Fire', spell: 'fire-ray' },
  zeal: { id: 'zeal', name: 'Zeal', spell: 'weapon-surge' }, moon: { id: 'moon', name: 'Moon', spell: 'moonbeam' },
};
/** Original to this game. Paizo's deities are Reserved Material under the ORC License. */
export const DEITIES: Record<string, Deity> = {
  ashanel: { ...o('ashanel', 'Ashanel, the Open Hand', 'Keeper of thresholds and sickbeds. Turns nobody away, and remembers who did.'), fonts: ['heal'], weapon: 'staff', domains: [DOMAINS.healing, DOMAINS.moon] },
  korrin: { ...o('korrin', 'Korrin, the Banked Fire', 'A smith god who teaches that patience and anger are the same heat.'), fonts: ['heal', 'harm'], weapon: 'mace', domains: [DOMAINS.fire, DOMAINS.zeal] },
  tollkeeper: { ...o('tollkeeper', 'The Tollkeeper', 'Stands at the last crossing. Takes one coin, and never the wrong person.'), fonts: ['heal', 'harm'], weapon: 'spear', domains: [DOMAINS.moon, DOMAINS.zeal] },
  ysolde: { ...o('ysolde', 'Ysolde Thrice-Crowned', 'A mortal queen who refused to stay dead until the war was won.'), fonts: ['heal', 'harm'], weapon: 'longsword', domains: [DOMAINS.zeal, DOMAINS.healing] },
};
