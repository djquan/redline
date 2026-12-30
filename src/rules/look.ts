export const BODY_MODELS = ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Mage', 'Skeleton_Rogue'] as const;
export const OTHER_BODIES = ['wolf', 'rat', 'ooze', 'imp', 'punch-dog', 'washer', 'excavator', 'hearth-crab', 'red-kite', 'bell-ray', 'night-shift', 'grandfather', 'receiver', 'wire-eel', 'mudhook'] as const;
export const usesRig = (body: Look['body']) => BODY_MODELS.some(id => id === body);
export type BodyModel = (typeof BODY_MODELS)[number];

/** Everything the renderer needs to draw someone. Colors are CSS hex. */
export interface Look {
  body: BodyModel | typeof OTHER_BODIES[number];
  skin: string; hair: string; cloth: string; accent: string; scale: number; headgear: boolean; cape: boolean;
  features: ('ears' | 'goblin-ears' | 'tusks' | 'beard' | 'horns' | 'glow' | 'tie' | 'satchel' | 'harness' | 'pockets' | 'braids' | 'scholar-hat' | 'mantle' | 'lute' | 'instant-camera' | 'radio-vest' | 'hard-hat' | 'driver-jacket' | 'spare-coat' | 'post-coat' | 'mail-cap' | 'war-crown' | 'shackles' | 'rush-hour' | 'shroud' | 'stalker' | 'boxing-band' | 'racing-pigeon' | 'kettle-apron' | 'market-apron' | 'cook-hat' | 'lock-crown' | 'academy-stole' | 'wet-hat' | 'oilskin' | 'inked-oilskin' | 'station-coat' | 'tin-relief' | 'red-scarf' | 'winter-wraps' | 'glasses' | 'cap' | 'floppy-ears' | 'collar' | 'inked-paw' | 'red-sneakers' | 'green-boots' | 'mittens')[]; tint?: string;
}

export const SKINS = ['#f6c9a4', '#e0a878', '#c08552', '#8d5a36', '#5c3a26', '#3d271c'];
export const GREENS = ['#8fb35a', '#6f9a4c', '#5b7d57', '#7e8f6a', '#a3a86a', '#6c7f86'];
export const HAIRS = ['#1d1a1c', '#4a2f22', '#8a4b28', '#c98a3e', '#e8d6a8', '#b9bcc4', '#7a2436', '#2f5d62'];
export const CLOTHS = ['#7a1f2b', '#a8452c', '#b98a2f', '#4d6b3a', '#2d6a68', '#35568a', '#4b3b78', '#3c4048', '#8a8f98'];
