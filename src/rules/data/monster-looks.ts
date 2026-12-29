import type { Look } from '../look';

const look = (body: Look['body'], o: Partial<Look> = {}): Look => ({ body, skin: '#c08552', hair: '#1d1a1c', cloth: '#3c4048', accent: '#7a1f2b', scale: 1, headgear: false, cape: false, features: [], ...o });

export const MONSTER_LOOKS: Record<string, Look> = {
  goblin: look('Rogue', { skin: '#7fa34e', cloth: '#6b4a2c', accent: '#8a5a2c', scale: 0.72, features: ['goblin-ears'] }),
  'goblin-elite': look('Barbarian', { skin: '#6f9a4c', cloth: '#4a2f22', accent: '#a8452c', scale: 0.78, features: ['goblin-ears', 'tusks'], headgear: true }),
  'goblin-caster': look('Mage', { skin: '#8fb35a', cloth: '#a8452c', accent: '#e0a030', scale: 0.72, features: ['goblin-ears'], headgear: true, cape: true }),
  orc: look('Barbarian', { skin: '#6c7f56', cloth: '#5a4634', features: ['tusks'], scale: 1.02 }),
  'orc-elite': look('Knight', { skin: '#5b7d57', cloth: '#5c2424', features: ['tusks'], scale: 1.08, cape: true }),
  skeleton: look('Skeleton_Minion'), 'skeleton-champion': look('Skeleton_Warrior', { headgear: true, cape: true, scale: 1.05 }), 'skeleton-giant': look('Skeleton_Warrior', { features: ['war-crown'], scale: 1.9 }),
  zombie: look('Barbarian', { skin: '#8b9a7a', hair: '#4a4a3c', cloth: '#5d5a48', features: ['shroud'] }), commuter: look('Rogue', { skin: '#93a08a', hair: '#3a3630', cloth: '#39424e', accent: '#8d1d2f', features: ['rush-hour'] }),
  motorman: look('Rogue', { skin: '#a9b0b8', hair: '#dfe3ea', cloth: '#1e2a48', accent: '#d8b13a', scale: 1.14, features: ['cap', 'tie', 'glow'] }),
  'zombie-brute': look('Barbarian', { skin: '#7d8c70', hair: '#33332a', cloth: '#4a4538', scale: 1.75, features: ['shackles'] }),
  ghoul: look('Rogue', { skin: '#b7b3a4', hair: '#8b8778', cloth: '#473f45', features: ['goblin-ears', 'stalker'], scale: 0.95 }), wight: look('Skeleton_Mage', { headgear: true, scale: 1.1, features: ['glow'] }),
  'punch-dog': look('punch-dog', { tint: '#ad4533' }),
  ink: look('ooze', { tint: '#4d37a3', scale: 1.12 }),
  receiver: look('receiver', { tint: '#9d2833', scale: 1.17 }),
  'wire-eel': look('wire-eel', { tint: '#396463', scale: 1.14 }),
  grandfather: look('grandfather', { tint: '#953322', scale: 1.18 }),
  'night-shift': look('night-shift', { tint: '#bd4031', scale: 1.24 }),
  'bell-ray': look('bell-ray', { tint: '#185eaa', scale: 1.08 }),
  'red-kite': look('red-kite', { tint: '#d33b22' }),
  'hearth-crab': look('hearth-crab', { tint: '#b03b26', scale: 1.33 }),
  mudhook: look('mudhook', { tint: '#208080', scale: 1.31 }),
  excavator: look('excavator', { tint: '#e79726', scale: 1.42 }),
  washer: look('washer', { tint: '#a6d6cf' }),
  rat: look('rat', { tint: '#6e5d52' }), wolf: look('wolf', { tint: '#6d6f74' }), ooze: look('ooze', { tint: '#7fae3d' }), imp: look('imp', { tint: '#a02c2c' }),
  cultist: look('Rogue_Hooded', { cloth: '#4b2b5e', accent: '#2a1838', cape: true }), adept: look('Mage', { cloth: '#38215a', accent: '#c23b8a', headgear: true, cape: true, features: ['glow'] }),
  looter: look('Rogue_Hooded', { cloth: '#3d4a3a', accent: '#2b2b2b' }), bruiser: look('Barbarian', { skin: '#e0a878', cloth: '#2f3540', accent: '#2f3540' }), archer: look('Rogue', { skin: '#8d5a36', cloth: '#2f4858', accent: '#20303a' }),
};
