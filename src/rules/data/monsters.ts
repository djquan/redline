import type { DamageType, Skill } from '../core';

export type OnHit = 'snag' | 'haul' | 'reel' | 'grab' | 'knockdown' | 'scoop' | 'blot' | 'imp-venom';
export interface MonsterAttack { name: string; bonus: number; dice: string; type: DamageType; traits: string[]; range?: number; reload?: number; extra?: { dice: string; type: DamageType }[]; onHit?: OnHit; requiresHold?: true; model?: string }
export interface MonsterDef {
  id: string; name: string; level: number; size: 'small' | 'medium' | 'large'; traits: string[]; hp: number; ac: number; fort: number; ref: number; will: number; perception: number; speed: number;
  abil: [number, number, number, number, number, number]; skills: Partial<Record<Skill, number>>; attacks: MonsterAttack[]; feats: string[];
  immune?: string[]; weak?: Partial<Record<DamageType, number>>; resist?: Partial<Record<DamageType | 'all', number>>; vision: 'normal' | 'low-light' | 'darkvision';
  spells?: { ids: string[]; dc: number; attack: number }; role: 'brute' | 'skirmisher' | 'archer' | 'caster'; world: 'old' | 'dc' | 'both'; body: string; desc: string;
}

const atk = (name: string, bonus: number, dice: string, type: DamageType, traits = '', extra: Partial<MonsterAttack> = {}): MonsterAttack => ({ name, bonus, dice, type, traits: traits ? traits.split(' ') : [], ...extra });
const UNDEAD = ['death-effects', 'disease', 'paralyzed', 'poison', 'unconscious', 'bleed'];
const BONES = { cold: 5, electricity: 5, fire: 5, piercing: 5, slashing: 5 };

/** Stat blocks follow Pathfinder Monster Core and NPC Core. "Reskins" keep the numbers and change the story. */
export const RUN_FOES: MonsterDef[] = [
  { id: 'goblin-warrior', name: 'Goblin Warrior', level: -1, size: 'small', traits: ['goblin', 'humanoid'], hp: 6, ac: 16, fort: 5, ref: 7, will: 3, perception: 2, speed: 25, abil: [0, 3, 1, 0, -1, 1], skills: { acrobatics: 5, athletics: 2, stealth: 5 },
    attacks: [atk('Dogslicer', 7, '1d6', 'slashing', 'agile backstabber finesse', { model: 'shortsword' }), atk('Shortbow', 7, '1d6', 'piercing', 'deadly-d10', { range: 60, reload: 0, model: 'bow' })], feats: [], vision: 'darkvision', role: 'skirmisher', world: 'old', body: 'goblin', desc: 'Small, sharp, and numerous.' },
  { id: 'goblin-commando', name: 'Goblin Commando', level: 1, size: 'small', traits: ['goblin', 'humanoid'], hp: 18, ac: 17, fort: 7, ref: 8, will: 5, perception: 5, speed: 25, abil: [3, 3, 2, -1, 0, 2], skills: { acrobatics: 6, athletics: 6, intimidation: 5, stealth: 6 },
    attacks: [atk('Horsechopper', 8, '1d8+3', 'slashing', 'reach trip versatile-p', { model: 'glaive' }), atk('Shortbow', 8, '1d6', 'piercing', 'deadly-d10', { range: 60, reload: 0, model: 'bow' })], feats: [], vision: 'darkvision', role: 'brute', world: 'old', body: 'goblin-elite', desc: 'Reach, a hook, and a plan.' },
  { id: 'goblin-pyro', name: 'Goblin Pyro', level: 1, size: 'small', traits: ['goblin', 'humanoid'], hp: 15, ac: 17, fort: 5, ref: 9, will: 4, perception: 4, speed: 25, abil: [0, 4, 2, 0, -1, 3], skills: { acrobatics: 7, stealth: 7 },
    attacks: [atk('Fist', 7, '1d4', 'bludgeoning', 'agile finesse unarmed')], feats: ['burn-it'], vision: 'darkvision', role: 'caster', spells: { ids: ['ignition', 'breathe-fire', 'grease'], dc: 17, attack: 9 }, world: 'old', body: 'goblin-caster', desc: 'Has never once regretted a fire.' },
  { id: 'orc-scrapper', name: 'Orc Scrapper', level: 0, size: 'medium', traits: ['humanoid', 'orc'], hp: 18, ac: 14, fort: 5, ref: 4, will: 2, perception: 5, speed: 25, abil: [3, 2, 2, 0, 1, 0], skills: { athletics: 5, intimidation: 2 },
    attacks: [atk('Knuckle Dagger', 7, '1d6+3', 'piercing', 'agile disarm', { model: 'dagger' }), atk('Javelin', 4, '1d6+3', 'piercing', 'thrown-30', { range: 30, model: 'spear' })], feats: ['orc-ferocity'], vision: 'darkvision', role: 'brute', world: 'old', body: 'orc', desc: 'Doesn’t go down the first time.' },
  { id: 'orc-veteran', name: 'Orc Veteran', level: 1, size: 'medium', traits: ['humanoid', 'orc'], hp: 23, ac: 18, fort: 8, ref: 7, will: 4, perception: 6, speed: 25, abil: [4, 2, 3, -1, 1, 0], skills: { athletics: 7, intimidation: 4 },
    attacks: [atk('Necksplitter', 7, '1d8+4', 'slashing', 'forceful sweep', { model: 'axe' }), atk('Javelin', 5, '1d6+4', 'piercing', 'thrown-30', { range: 30, model: 'spear' })], feats: ['orc-ferocity', 'reactive-strike'], vision: 'darkvision', role: 'brute', world: 'old', body: 'orc-elite', desc: 'Punishes careless footwork.' },
  { id: 'skeleton-guard', name: 'Skeleton Guard', level: -1, size: 'medium', traits: ['mindless', 'skeleton', 'undead', 'unholy'], hp: 4, ac: 16, fort: 2, ref: 8, will: 2, perception: 2, speed: 25, abil: [2, 4, 0, -5, 0, 0], skills: { acrobatics: 6, athletics: 3 }, immune: UNDEAD, resist: BONES,
    attacks: [atk('Scimitar', 6, '1d6+2', 'slashing', 'forceful sweep', { model: 'bone-blade' }), atk('Shortbow', 6, '1d6', 'piercing', 'deadly-d10', { range: 60, reload: 0, model: 'bow' })], feats: [], vision: 'darkvision', role: 'skirmisher', world: 'both', body: 'skeleton', desc: 'No fear. Plenty of gaps for a blade to slip through. Use a hammer.' },
  { id: 'skeletal-champion', name: 'Skeletal Champion', level: 2, size: 'medium', traits: ['skeleton', 'undead', 'unholy'], hp: 25, ac: 19, fort: 5, ref: 10, will: 6, perception: 8, speed: 25, abil: [4, 4, 1, -1, 2, 1], skills: { acrobatics: 8, athletics: 8, intimidation: 7 }, immune: UNDEAD, resist: BONES,
    attacks: [atk('Longsword', 10, '1d8+4', 'slashing', 'versatile-p', { model: 'bone-blade' }), atk('Claw', 10, '1d6+4', 'slashing', 'agile unarmed')], feats: ['reactive-strike'], vision: 'darkvision', role: 'brute', world: 'both', body: 'skeleton-champion', desc: 'Remembers how to fight, and little else.' },
  { id: 'zombie-shambler', name: 'Zombie Shambler', level: -1, size: 'medium', traits: ['mindless', 'undead', 'unholy', 'zombie'], hp: 20, ac: 12, fort: 6, ref: 0, will: 2, perception: 0, speed: 25, abil: [3, -2, 2, -5, 0, -2], skills: { athletics: 7 }, immune: UNDEAD, weak: { vitality: 5, slashing: 5 },
    attacks: [atk('Fist', 7, '1d6+3', 'bludgeoning', 'unarmed', { onHit: 'grab' }), atk('Jaws', 7, '1d8+3', 'piercing', 'unarmed', { requiresHold: true })], feats: ['zombie-slow'], vision: 'darkvision', role: 'brute', world: 'both', body: 'zombie', desc: 'Slow. There is always another one.' },
  { id: 'plague-zombie', name: 'Rush-Hour Dead', level: 1, size: 'medium', traits: ['mindless', 'undead', 'unholy', 'zombie'], hp: 50, ac: 13, fort: 6, ref: 3, will: 4, perception: 3, speed: 25, abil: [4, -2, 3, -5, 0, -2], skills: { athletics: 9 }, immune: UNDEAD, weak: { vitality: 10, slashing: 10 },
    attacks: [atk('Fist', 9, '1d8+4', 'bludgeoning', 'unarmed', { onHit: 'grab' }), atk('Jaws', 9, '1d12+4', 'piercing', 'unarmed', { requiresHold: true })], feats: ['zombie-slow'], vision: 'darkvision', role: 'brute', world: 'dc', body: 'commuter', desc: 'Still waiting for the train. Watch those hands. One good grab and the teeth come next.' },
  { id: 'ghoul-stalker', name: 'Ghoul Stalker', level: 1, size: 'medium', traits: ['ghoul', 'undead', 'unholy'], hp: 16, ac: 17, fort: 4, ref: 9, will: 5, perception: 7, speed: 25, abil: [1, 4, 1, 1, 2, 2], skills: { acrobatics: 7, athletics: 8, stealth: 7 }, immune: UNDEAD,
    attacks: [atk('Jaws', 9, '1d8+1', 'piercing', 'finesse unarmed'), atk('Claw', 9, '1d6+1', 'slashing', 'agile finesse unarmed', { onHit: 'grab' })], feats: ['stench'], vision: 'darkvision', role: 'skirmisher', world: 'both', body: 'ghoul', desc: 'You smell it before you see it. Stay outside the stench if you can.' },
  { id: 'wight', name: 'Barrow Wight', level: 3, size: 'medium', traits: ['undead', 'unholy', 'wight'], hp: 40, ac: 18, fort: 11, ref: 6, will: 10, perception: 10, speed: 25, abil: [4, 1, 4, 0, 3, 2], skills: { athletics: 10, intimidation: 9, stealth: 8 }, immune: UNDEAD,
    attacks: [atk('Grave Blade', 12, '1d4+6', 'piercing', 'agile finesse versatile-s', { model: 'bone-blade' }), atk('Claw', 12, '1d4+6', 'slashing', 'agile unarmed')], feats: ['final-spite'], vision: 'darkvision', role: 'brute', world: 'old', body: 'wight', desc: 'Hates you personally. Strikes once more as it falls.' },
  { id: 'giant-rat', name: 'Giant Rat', level: -1, size: 'small', traits: ['animal'], hp: 8, ac: 15, fort: 6, ref: 7, will: 3, perception: 5, speed: 30, abil: [1, 3, 2, -4, 1, -3], skills: { acrobatics: 5, athletics: 2, stealth: 5 },
    attacks: [atk('Jaws', 7, '1d6+1', 'piercing', 'agile finesse unarmed')], feats: [], vision: 'low-light', role: 'skirmisher', world: 'both', body: 'rat', desc: 'In one world, a dungeon staple. In the other, a commuter.' },
  { id: 'wolf', name: 'Wolf', level: 1, size: 'medium', traits: ['animal'], hp: 24, ac: 15, fort: 6, ref: 9, will: 5, perception: 7, speed: 35, abil: [2, 4, 1, -4, 2, -2], skills: { acrobatics: 7, athletics: 6, stealth: 7 },
    attacks: [atk('Jaws', 9, '1d6+2', 'piercing', 'unarmed', { onHit: 'knockdown' })], feats: ['pack-attack'], vision: 'low-light', role: 'skirmisher', world: 'both', body: 'wolf', desc: 'Never alone, and better for it.' },
  { id: 'sewer-ooze', name: 'Sewer Ooze', level: 1, size: 'medium', traits: ['mindless', 'ooze'], hp: 40, ac: 8, fort: 9, ref: 1, will: 3, perception: 3, speed: 10, abil: [2, -5, 4, -5, 0, -5], skills: { stealth: 1 }, immune: ['acid', 'critical-hits', 'precision', 'unconscious', 'visual', 'bleed', 'mental'],
    attacks: [atk('Pseudopod', 9, '1d6+1', 'bludgeoning', 'unarmed', { extra: [{ dice: '1d4', type: 'acid' }] })], feats: ['filth-wave'], vision: 'darkvision', role: 'brute', world: 'both', body: 'ooze', desc: 'Slow and unbothered. Can’t be critically hit.' },
  { id: 'imp', name: 'Imp', level: 1, size: 'small', traits: ['fiend', 'unholy'], hp: 15, ac: 17, fort: 5, ref: 9, will: 7, perception: 7, speed: 40, abil: [-1, 4, 0, 1, 2, 2], skills: { acrobatics: 7, arcana: 6, deception: 7, religion: 5 }, resist: { poison: 3 },
    attacks: [atk('Stinger', 9, '1d4-1', 'piercing', 'agile finesse', { onHit: 'imp-venom' })], feats: ['fiendish-healing'], vision: 'darkvision', role: 'skirmisher', world: 'both', body: 'imp', desc: 'Has read the contract. You haven’t.' },
  { id: 'cultist', name: 'Riftbound Cultist', level: 1, size: 'medium', traits: ['human', 'humanoid'], hp: 20, ac: 17, fort: 7, ref: 8, will: 4, perception: 4, speed: 25, abil: [4, 3, 2, 1, -1, 0], skills: { deception: 3, intimidation: 3, occultism: 4, stealth: 6 },
    attacks: [atk('Dagger', 7, '1d4+4', 'piercing', 'agile versatile-s', { model: 'dagger' }), atk('Thrown Dagger', 6, '1d4+4', 'piercing', 'agile thrown-10', { range: 10, model: 'dagger' })], feats: ['fanatical-frenzy'], vision: 'normal', role: 'skirmisher', world: 'both', body: 'cultist', desc: 'Hurt one and it hits harder.' },
  { id: 'rift-adept', name: 'Rift Adept', level: 2, size: 'medium', traits: ['human', 'humanoid'], hp: 24, ac: 16, fort: 5, ref: 7, will: 10, perception: 7, speed: 25, abil: [0, 2, 1, 4, 2, 1], skills: { arcana: 8, occultism: 8, deception: 5 },
    attacks: [atk('Staff', 6, '1d4', 'bludgeoning', '', { model: 'staff' })], feats: [], vision: 'normal', role: 'caster', spells: { ids: ['electric-arc', 'void-warp', 'force-barrage', 'fear', 'enfeeble'], dc: 18, attack: 10 }, world: 'both', body: 'adept', desc: 'Knows a word that makes your hands shake.' },
  { id: 'bandit', name: 'Looter', level: 2, size: 'medium', traits: ['human', 'humanoid'], hp: 30, ac: 19, fort: 7, ref: 9, will: 6, perception: 6, speed: 25, abil: [3, 3, 1, 0, 2, 1], skills: { athletics: 6, deception: 5, intimidation: 6, stealth: 8 },
    attacks: [atk('Machete', 9, '1d6+5', 'slashing', 'deadly-d8 sweep', { model: 'sword' }), atk('Sling', 9, '1d6+3', 'bludgeoning', '', { range: 50, reload: 1 })], feats: [], vision: 'normal', role: 'skirmisher', world: 'dc', body: 'looter', desc: 'Keeps a sling in one pocket and your wallet in the other.' },
  { id: 'ruffian-foe', name: 'Turnstile Bruiser', level: 2, size: 'medium', traits: ['human', 'humanoid'], hp: 30, ac: 18, fort: 9, ref: 8, will: 6, perception: 8, speed: 25, abil: [3, 2, 3, -1, 2, 0], skills: { athletics: 7, intimidation: 6, stealth: 6 },
    attacks: [atk('Club', 9, '1d6+5', 'bludgeoning', '', { model: 'club' }), atk('Fist', 9, '1d4+5', 'bludgeoning', 'agile unarmed')], feats: ['reactive-strike', 'sneak-attack'], vision: 'normal', role: 'brute', world: 'dc', body: 'bruiser', desc: 'Waits for you to turn your back. Step away carefully.' },
  { id: 'archer-sentry', name: 'Rooftop Archer', level: 2, size: 'medium', traits: ['human', 'humanoid'], hp: 30, ac: 17, fort: 7, ref: 10, will: 7, perception: 11, speed: 25, abil: [2, 4, 1, 0, 3, 0], skills: { acrobatics: 8, athletics: 6, intimidation: 4 },
    attacks: [atk('Shortsword', 10, '1d6+4', 'piercing', 'agile finesse versatile-s', { model: 'shortsword' }), atk('Longbow', 10, '1d8+3', 'piercing', 'deadly-d10 volley-30', { range: 100, reload: 0, model: 'bow' })], feats: [], vision: 'normal', role: 'archer', world: 'both', body: 'archer', desc: 'Prefers you at the far end of a platform.' },
  { id: 'skeletal-giant', name: 'Skeletal Giant', level: 3, size: 'large', traits: ['mindless', 'skeleton', 'undead', 'unholy', 'giant'], hp: 50, ac: 17, fort: 8, ref: 8, will: 7, perception: 7, speed: 30, abil: [5, 1, 3, -5, 0, 2], skills: { athletics: 12, intimidation: 9 }, immune: UNDEAD, resist: BONES,
    attacks: [atk('Glaive', 12, '1d8+7', 'slashing', 'deadly-d8 forceful reach', { model: 'glaive' }), atk('Horns', 12, '1d10+5', 'piercing', 'agile')], feats: [], vision: 'darkvision', role: 'brute', world: 'both', body: 'skeleton-giant', desc: 'Large. Ten feet of reach, and it uses all of it.' },
  { id: 'zombie-brute', name: 'Zombie Brute', level: 2, size: 'large', traits: ['mindless', 'undead', 'unholy', 'zombie'], hp: 70, ac: 15, fort: 10, ref: 3, will: 6, perception: 4, speed: 25, abil: [5, -3, 4, -5, 0, -2], skills: { athletics: 11 }, immune: UNDEAD, weak: { vitality: 10, slashing: 10 },
    attacks: [atk('Fist', 11, '1d12+5', 'bludgeoning', 'reach unarmed')], feats: ['zombie-slow'], vision: 'darkvision', role: 'brute', world: 'both', body: 'zombie-brute', desc: 'Those arms can reach across a ten-foot gap.' },
];

// These original opponents are available in practice. Keep the Last Train's seeded pool intact.
const otherLines: MonsterDef[] = [
  { id: 'receiver', name: 'The Receiver', level: 3, size: 'large', traits: ['construct', 'mindless'],
    hp: 58, ac: 18, fort: 10, ref: 5, will: 8, perception: 6, speed: 20, abil: [5, 0, 5, -5, 2, 0], skills: { athletics: 11 },
    attacks: [atk('Cable jaws', 11, '1d10+4', 'piercing', 'unarmed reach'),
      atk('Reel hook', 9, '1d6+2', 'slashing', 'unarmed', { range: 30, reload: 0, onHit: 'reel' })],
    feats: ['playback'], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 7 },
    vision: 'darkvision', role: 'brute', world: 'both', body: 'receiver',
    desc: 'Marks each hero’s square at the start of the round, also marking the four squares beside it at half health or less. At round’s end the marks shock anyone there, even the Receiver. Weak to electricity.' },
  { id: 'wire-eel', name: 'Wire Eel', level: 2, size: 'medium', traits: ['animal', 'amphibious'],
    hp: 32, ac: 16, fort: 7, ref: 10, will: 6, perception: 8, speed: 25, abil: [3, 3, 2, -4, 2, 1], skills: { acrobatics: 8 },
    attacks: [atk('Hook teeth', 9, '1d6+3', 'piercing', 'agile unarmed', { onHit: 'snag' })],
    feats: ['river-stride'], immune: ['electricity'], weak: { cold: 5 },
    vision: 'darkvision', role: 'skirmisher', world: 'both', body: 'wire-eel',
    desc: 'Its bite leaves you off-guard until your next turn. A critical hit on a cable carrier makes them drop the plug instead. Immune to electricity, weak to cold.' },
  { id: 'grandfather', name: 'Grandfather', level: 3, size: 'large', traits: ['construct', 'mindless'],
    hp: 50, ac: 18, fort: 11, ref: 6, will: 7, perception: 8, speed: 20, abil: [5, 1, 4, -5, 1, 0], skills: { athletics: 10 },
    attacks: [atk('Pendulum', 10, '1d10+4', 'bludgeoning', 'reach unarmed', { onHit: 'scoop' }),
      atk('Watch chain', 9, '1d6+2', 'slashing', 'unarmed', { range: 30, reload: 0, onHit: 'reel' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 6 },
    vision: 'darkvision', role: 'brute', world: 'old', body: 'grandfather',
    desc: 'The clock takes back the striped part of its health each round. Use Gear → Jam clock within 30 feet to stop it. Weak to electricity.' },
  { id: 'night-shift', name: 'Night Shift', level: 3, size: 'large', traits: ['construct', 'mindless'],
    hp: 55, ac: 18, fort: 11, ref: 6, will: 7, perception: 8, speed: 20, abil: [5, 1, 4, -5, 1, 0], skills: { athletics: 10 },
    attacks: [atk('Clinker', 10, '1d8+4', 'bludgeoning', 'reach unarmed', { extra: [{ dice: '1d4', type: 'fire' }] }),
      atk('Hot coals', 9, '1d8+2', 'fire', 'unarmed', { range: 25, reload: 0 })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental', 'fire'], weak: { cold: 6 },
    vision: 'darkvision', role: 'brute', world: 'old', body: 'night-shift',
    desc: 'A walking stove with a long shovel. Both attacks can set oil alight. Fireproof, weak to cold.' },
  { id: 'bell-ray', name: 'Bell Ray', level: 2, size: 'medium', traits: ['animal', 'amphibious'],
    hp: 34, ac: 16, fort: 6, ref: 10, will: 7, perception: 8, speed: 30, abil: [1, 4, 1, -3, 2, 1], skills: { acrobatics: 10 },
    attacks: [atk('Tail barb', 9, '1d6+2', 'piercing', 'agile finesse unarmed'), atk('Discharge', 9, '1d6+1', 'electricity', 'unarmed', { range: 35, reload: 0 })],
    feats: ['river-stride'], immune: ['electricity'], weak: { piercing: 4 },
    vision: 'low-light', role: 'archer', world: 'both', body: 'bell-ray',
    desc: 'Skims over water. A shock in the shallows jumps to other waders within 15 feet. Keep to dry ground. Immune to electricity, weak to piercing.' },
  { id: 'red-kite', name: 'Red Kite', level: 2, size: 'medium', traits: ['construct', 'mindless'],
    hp: 31, ac: 16, fort: 6, ref: 10, will: 5, perception: 9, speed: 30, abil: [2, 4, 1, -5, 2, 0], skills: { acrobatics: 10 },
    attacks: [atk('Bill', 9, '1d6+3', 'piercing', 'agile unarmed'), atk('Towline', 9, '1d6+2', 'slashing', 'unarmed', { range: 40, reload: 0, onHit: 'reel' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { fire: 5 },
    vision: 'darkvision', role: 'archer', world: 'both', body: 'red-kite',
    desc: 'A track clearer folded from old orders. Its towline pulls you five feet toward it, even over a drop. Close in or set its wings on fire.' },
  { id: 'mudhook', name: 'Mudhook', level: 3, size: 'large', traits: ['construct', 'mindless'],
    hp: 52, ac: 18, fort: 11, ref: 6, will: 7, perception: 10, speed: 20, abil: [4, 2, 5, -5, 1, -5], skills: { athletics: 11 },
    attacks: [atk('Fluke', 12, '1d10+5', 'piercing', 'reach unarmed'), atk('Haul in', 11, '1d6+3', 'bludgeoning', 'unarmed', { range: 50, onHit: 'haul' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 5 },
    vision: 'darkvision', role: 'archer', world: 'old', body: 'mudhook',
    desc: 'An anchor that hauls you in on a chain. Keep a crate or a friend between you to jam its drum. Its copper winding conducts electricity.' },
  { id: 'hearth-crab', name: 'Hearth Crab', level: 3, size: 'large', traits: ['animal', 'amphibious'],
    hp: 48, ac: 18, fort: 11, ref: 7, will: 5, perception: 8, speed: 25, abil: [5, 1, 4, -4, 2, -1], skills: { athletics: 11 },
    attacks: [atk('Sweeping claw', 11, '1d8+4', 'bludgeoning', 'unarmed', { onHit: 'scoop' })],
    feats: ['river-stride'], resist: { piercing: 4 }, weak: { cold: 5 },
    vision: 'low-light', role: 'brute', world: 'old', body: 'hearth-crab',
    desc: 'Wears a salvaged roof for a shell. Wades at full speed and pushes you back five feet with its claw. Cold slows its heart. Resists piercing.' },
  { id: 'printers-ink', name: 'Printer’s Ink', level: 2, size: 'medium', traits: ['mindless', 'ooze'],
    hp: 38, ac: 12, fort: 8, ref: 5, will: 4, perception: 6, speed: 20, abil: [3, 0, 3, -5, 1, -5], skills: { stealth: 6 },
    attacks: [atk('Blot', 9, '1d6+2', 'bludgeoning', 'unarmed', { onHit: 'blot' })],
    feats: ['ink-swimmer'], immune: ['critical-hits', 'precision', 'visual', 'bleed', 'mental'], weak: { cold: 5 },
    vision: 'darkvision', role: 'brute', world: 'dc', body: 'ink',
    desc: 'Glides through ink and splashes your eyes. Cold sets it solid. Immune to critical hits and precision damage.' },
  { id: 'iron-jaw', name: 'The Iron Jaw', level: 2, size: 'large', traits: ['construct', 'mindless'],
    hp: 36, ac: 16, fort: 10, ref: 4, will: 6, perception: 5, speed: 20, abil: [5, -1, 4, -5, 0, -5], skills: { athletics: 10 },
    attacks: [atk('Scoop', 9, '1d10+4', 'bludgeoning', 'reach unarmed', { onHit: 'scoop' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 5 },
    vision: 'darkvision', role: 'brute', world: 'dc', body: 'excavator',
    desc: 'Its shovel reaches ten feet and pushes you back five on a hit. Bare wire runs right through the hinge. Weak to electricity.' },
  { id: 'ticket-hound', name: 'Ticket Hound', level: 1, size: 'medium', traits: ['construct', 'mindless'],
    hp: 22, ac: 16, fort: 7, ref: 9, will: 3, perception: 7, speed: 35, abil: [3, 4, 2, -5, 1, -5], skills: { athletics: 8, acrobatics: 8 },
    attacks: [atk('Punch and hold', 9, '1d6+3', 'piercing', 'unarmed', { onHit: 'grab' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 4 }, resist: { slashing: 3 },
    vision: 'darkvision', role: 'skirmisher', world: 'dc', body: 'punch-dog',
    desc: 'A ticket punch on four legs. Its jaws can hold you in place. Try electricity, or a blunt instrument.' },
  { id: 'spin-cycle', name: 'Runaway Washer', level: 2, size: 'medium', traits: ['construct', 'mindless'],
    hp: 29, ac: 17, fort: 10, ref: 5, will: 4, perception: 6, speed: 20, abil: [4, 1, 3, -5, 0, -5], skills: { athletics: 9 },
    attacks: [atk('Spin cycle', 10, '1d8+4', 'bludgeoning', 'unarmed', { onHit: 'knockdown' })],
    feats: [], immune: ['disease', 'poison', 'bleed', 'mental'], weak: { electricity: 5 }, resist: { piercing: 3 },
    vision: 'darkvision', role: 'brute', world: 'dc', body: 'washer',
    desc: 'The drum turns until it gets its quarter back. Can knock you down after a hit. Resistant to piercing, weak to electricity.' },
];

export const MONSTERS: Record<string, MonsterDef> = Object.fromEntries([...RUN_FOES, ...otherLines].map(m => [m.id, m]));

/** What a foe's special abilities do, in the words the player sees. */
export const FOE_TRAITS: Record<string, [name: string, text: string]> = {
  'time-cards': ['Time cards', 'When the stove hurts a hero, a card comes loose. Anyone can use it under Gear. Clock a worker out to chill and slow the stove, or borrow their hour for one extra action. One card per round. Hold one at a time.'],
  playback: ['Playback', 'Records your squares at the start of each round. Move off red before the shock at round end. At half health the marks spread into crosses. Once a round, one hero can use Return call under Gear to clear their square and shock the Receiver.'],
  'slow-reel': ['Slow reel', 'Your first Return call is free in round one.'],
  'river-stride': ['River Stride', 'Moves at full speed through water.'],
  'ink-swimmer': ['Ink Swimmer', 'Moves at full speed through spilled ink.'],
  conducts: ['Stand Clear', 'Lights up a lane, and on its next turn a train comes down it. Anyone still in the lane takes 2d8. A Reflex save halves it, a critical success avoids it, and a critical failure doubles it.'],
  nonstop: ['Non-Stop Service', 'As soon as one train has gone through, it calls the next.'],
  timetable: ['It Always Leaves', 'The first time it would drop, it gets up at half its Hit Points, shakes off what was done to it, and runs its trains without a gap.'],
  'reactive-strike': ['Reactive Strike', 'Once a round, strikes someone in reach who moves, shoots, casts, or stands up. Step to get away safely.'],
  'pack-attack': ['Pack Attack', '+1d4 damage when two of its friends are next to the target.'],
  'sneak-attack': ['Sneak Attack', '+1d6 damage to anyone off-guard.'],
  'orc-ferocity': ['Ferocity', 'The first time it would drop, it stays up at 1 Hit Point.'],
  'zombie-slow': ['Slow', 'Two actions a turn, and no reactions.'],
  stench: ['Stench', 'Enter or start a turn within 10 feet and make a Fortitude save. Failure makes you sickened 1. Critical failure also slows you until you recover.'],
  'final-spite': ['Final Spite', 'Strikes whoever drops it, if they’re next to it.'],
  'filth-wave': ['Filth Wave', 'Once a fight, soaks everyone within 20 feet and slows their footing.'],
  'fanatical-frenzy': ['Fanatical Frenzy', 'Once hurt, it can gain +1 to hit and +2 damage.'],
  'fiendish-healing': ['Fiendish Healing', 'Spends an action to regain 1d6 Hit Points.'],
  'burn-it': ['Burn It', 'Its fire hurts a little more.'],
};
export const ON_HIT: Record<OnHit, string> = { haul: 'pulls you up to 15 feet on a damaging hit. If blocked short of the Mudhook, the chain jams and deals 2d6 damage to it', snag: 'leaves you off-guard until your turn on a damaging hit. On a critical hit you drop the cable instead if carrying it', reel: 'pulls you 5 feet closer on a damaging hit', blot: 'dazzles through the end of your next turn on a damaging hit', scoop: 'pushes you back 5 feet on a damaging hit', grab: 'can follow a hit with a grab', knockdown: 'can follow a hit with a knockdown', 'imp-venom': 'poisons on a hit' };

const XP_BY_GAP: Record<number, number> = { [-4]: 10, [-3]: 15, [-2]: 20, [-1]: 30, 0: 40, 1: 60, 2: 80, 3: 120, 4: 160 };
export const THREATS = ['trivial', 'low', 'moderate', 'severe', 'extreme'] as const;
export type Threat = (typeof THREATS)[number];
const BUDGET: Record<Threat, [base: number, perCharacter: number]> = { trivial: [40, 10], low: [60, 20], moderate: [80, 20], severe: [120, 30], extreme: [160, 40] };

export const xpValue = (monsterLevel: number, partyLevel: number) => {
  const gap = monsterLevel - partyLevel;
  if (gap < -4) return 0;
  return XP_BY_GAP[Math.min(4, gap)]!;
};
export function budgetFor(threat: Threat, partySize: number) {
  // Below three heroes the flat Low adjustment would reach or fall below Trivial.
  if (threat === 'low' && partySize < 3) return 15 * partySize;
  return BUDGET[threat][0] + (partySize - 4) * BUDGET[threat][1];
}
export function threatOf(xp: number, partySize: number): Threat | 'beyond extreme' {
  if (xp > budgetFor('extreme', partySize)) return 'beyond extreme';
  return THREATS.find((t) => xp <= budgetFor(t, partySize)) ?? 'extreme';
}

/** An available roll must be able to finish in the requested tier with at most ten foes. */
export function encounterRoll(pool: MonsterDef[], threat: Threat, partySize: number, partyLevel: number, mode: 'practice' | 'ride' = 'practice') {
  const budget = budgetFor(threat, partySize), cost = (m: MonsterDef) => xpValue(m.level, partyLevel);
  const costs = [...new Set(pool.map(cost))].filter(n => n > 0);
  const reachable = (xp: number, slots: number): boolean => xp <= budget &&
    (threatOf(xp, partySize) === threat || (slots > 0 && costs.some(n => reachable(xp + n, slots - 1))));
  const options = (xp: number, slots: number) => pool.filter(m => cost(m) > 0 && reachable(xp + cost(m), slots - 1));
  const first = options(0, 10);
  if (!first.length) return;
  // Extreme practice fights need someone to engage the party while the
  // front line closes. Keep the Ride's existing seeded draws intact.
  const formation = mode === 'practice' && threat === 'extreme' && partySize >= 3;
  return (random: () => number) => {
    const picks: string[] = [];
    let xp = 0, fits = first;
    while (fits.length) {
      if (formation && picks.length < 2) {
        const front = picks.length === 1;
        const specialists = fits.filter(m => front ? m.role === 'brute' : m.role === 'archer' || m.role === 'caster');
        const mobile = front ? specialists.filter(m => m.level >= partyLevel && m.speed >= 25 && !m.feats.includes('zombie-slow')) : [];
        if (mobile.length) fits = mobile;
        else if (specialists.length) fits = specialists;
      }
      const pick = fits[Math.floor(random() * fits.length)]!;
      picks.push(pick.id);
      xp += cost(pick);
      if (picks.length === 10) break;
      fits = options(xp, 10 - picks.length);
    }
    return picks;
  };
}

export function rollEncounter(pool: MonsterDef[], threat: Threat, partySize: number, partyLevel: number, random: () => number): string[] {
  return encounterRoll(pool, threat, partySize, partyLevel)?.(random) ?? [];
}
