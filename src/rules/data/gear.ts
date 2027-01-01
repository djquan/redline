import type { DamageType } from '../core';

export type WeaponCategory = 'unarmed' | 'simple' | 'martial' | 'advanced';
export interface Weapon {
  id: string; name: string; category: WeaponCategory; die: number; type: DamageType; hands: 1 | 2; price: number; group: string;
  traits: string[]; range?: number; reload?: number; ancestry?: string; model: string;
}

const w = (
  id: string, name: string, category: WeaponCategory, die: number, type: DamageType, hands: 1 | 2, price: number, group: string, traits: string, model: string,
  extra: Partial<Weapon> = {},
): Weapon => ({ id, name, category, die, type, hands, price, group, traits: traits ? traits.split(' ') : [], model, ...extra });

const B = 'bludgeoning', P = 'piercing', S = 'slashing';

/** Prices in gold pieces. */
export const WEAPONS = Object.fromEntries([
  w('fist', 'Fist', 'unarmed', 4, B, 1, 0, 'brawling', 'agile finesse nonlethal unarmed', ''),
  w('club', 'Club', 'simple', 6, B, 1, 0, 'club', 'thrown-10', 'club'),
  w('dagger', 'Dagger', 'simple', 4, P, 1, 0.2, 'knife', 'agile finesse thrown-10 versatile-s', 'dagger'),
  w('light-mace', 'Light Mace', 'simple', 4, B, 1, 0.4, 'club', 'agile finesse shove', 'mace'),
  w('mace', 'Mace', 'simple', 6, B, 1, 1, 'club', 'shove', 'mace'),
  w('spear', 'Spear', 'simple', 6, P, 1, 0.1, 'spear', 'thrown-20', 'spear'),
  w('staff', 'Staff', 'simple', 4, B, 1, 0, 'club', 'two-hand-d8', 'staff'),
  w('crossbow', 'Crossbow', 'simple', 8, P, 2, 3, 'crossbow', '', 'crossbow', { range: 120, reload: 1 }),
  w('shortsword', 'Shortsword', 'martial', 6, P, 1, 0.9, 'sword', 'agile finesse versatile-s', 'shortsword'),
  w('longsword', 'Longsword', 'martial', 8, S, 1, 1, 'sword', 'versatile-p', 'sword'),
  w('scimitar', 'Scimitar', 'martial', 6, S, 1, 1, 'sword', 'forceful sweep', 'sword'),
  w('rapier', 'Rapier', 'martial', 6, P, 1, 2, 'sword', 'deadly-d8 disarm finesse', 'rapier'),
  w('bastard-sword', 'Bastard Sword', 'martial', 8, S, 1, 4, 'sword', 'two-hand-d12', 'greatsword'),
  w('greatsword', 'Greatsword', 'martial', 12, S, 2, 2, 'sword', 'versatile-p', 'greatsword'),
  w('hatchet', 'Hatchet', 'martial', 6, S, 1, 0.4, 'axe', 'agile sweep thrown-10', 'axe'),
  w('battle-axe', 'Battle Axe', 'martial', 8, S, 1, 1, 'axe', 'sweep', 'axe'),
  w('greataxe', 'Greataxe', 'martial', 12, S, 2, 2, 'axe', 'sweep', 'greataxe'),
  w('light-hammer', 'Light Hammer', 'martial', 6, B, 1, 0.3, 'hammer', 'agile thrown-20', 'hammer'),
  w('warhammer', 'Warhammer', 'martial', 8, B, 1, 1, 'hammer', 'shove', 'hammer'),
  w('maul', 'Maul', 'martial', 12, B, 2, 3, 'hammer', 'shove', 'maul'),
  w('glaive', 'Glaive', 'martial', 8, S, 2, 1, 'polearm', 'deadly-d8 forceful reach', 'glaive'),
  w('halberd', 'Halberd', 'martial', 10, P, 2, 2, 'polearm', 'reach versatile-s', 'glaive'),
  w('whip', 'Whip', 'martial', 4, S, 1, 0.1, 'flail', 'disarm finesse nonlethal reach trip', 'dagger'),
  w('shortbow', 'Shortbow', 'martial', 6, P, 2, 3, 'bow', 'deadly-d10', 'bow', { range: 60, reload: 0 }),
  w('longbow', 'Longbow', 'martial', 8, P, 2, 6, 'bow', 'deadly-d10 volley-30', 'bow', { range: 100, reload: 0 }),
  w('dogslicer', 'Dogslicer', 'martial', 6, S, 1, 0.1, 'sword', 'agile backstabber finesse', 'shortsword', { ancestry: 'goblin' }),
  w('horsechopper', 'Horsechopper', 'martial', 8, S, 2, 0.9, 'polearm', 'reach trip versatile-p', 'glaive', { ancestry: 'goblin' }),
].map((x) => [x.id, x])) as Record<string, Weapon>;

export type ArmorCategory = 'unarmored' | 'light' | 'medium' | 'heavy';
export interface Armor { id: string; name: string; category: ArmorCategory; ac: number; dexCap: number; check: number; speed: number; str: number; price: number; metal: boolean }
const a = (id: string, name: string, category: ArmorCategory, ac: number, dexCap: number, check: number, speed: number, str: number, price: number, metal = false): Armor =>
  ({ id, name, category, ac, dexCap, check, speed, str, price, metal });

export const ARMORS = Object.fromEntries([
  a('clothing', 'Explorer’s Clothing', 'unarmored', 0, 5, 0, 0, 0, 0.1),
  a('padded', 'Padded Armor', 'light', 1, 3, 0, 0, 0, 0.2),
  a('leather', 'Leather Armor', 'light', 1, 4, -1, 0, 0, 2),
  a('studded', 'Studded Leather', 'light', 2, 3, -1, 0, 1, 3),
  a('chain-shirt', 'Chain Shirt', 'light', 2, 3, -1, 0, 1, 5, true),
  a('hide', 'Hide Armor', 'medium', 3, 2, -2, -5, 2, 2),
  a('scale', 'Scale Mail', 'medium', 3, 2, -2, -5, 2, 4, true),
  a('chain-mail', 'Chain Mail', 'medium', 4, 1, -2, -5, 3, 6, true),
  a('breastplate', 'Breastplate', 'medium', 4, 1, -2, -5, 3, 8, true),
].map((x) => [x.id, x])) as Record<string, Armor>;

export interface Shield { id: string; name: string; ac: number; hardness: number; hp: number; price: number; model: string }
export const SHIELDS: Record<string, Shield> = {
  buckler: { id: 'buckler', name: 'Buckler', ac: 1, hardness: 3, hp: 6, price: 1, model: 'shield_round' },
  'wooden-shield': { id: 'wooden-shield', name: 'Wooden Shield', ac: 2, hardness: 3, hp: 12, price: 1, model: 'shield_square' },
  'steel-shield': { id: 'steel-shield', name: 'Steel Shield', ac: 2, hardness: 5, hp: 20, price: 2, model: 'shield_badge' },
};

export interface Bomb { dice: string; type: DamageType; splash: number; persistent: string }
export interface Consumable { id: string; name: string; price: number; desc: string; heal?: string; bomb?: Bomb }
export const CONSUMABLES: Record<string, Consumable> = {
  'healing-potion': { id: 'healing-potion', name: 'Minor Healing Potion', price: 4, heal: '1d8', desc: 'Restores 1d8 Hit Points. Drink it or give it to an adjacent ally.' },
  'elixir-of-life': { id: 'elixir-of-life', name: 'Minor Elixir of Life', price: 3, heal: '1d6', desc: 'Restores 1d6 Hit Points.' },
  'alchemists-fire': { id: 'alchemists-fire', name: 'Alchemist’s Fire', price: 3, bomb: { dice: '1d8', type: 'fire', splash: 1, persistent: '1' }, desc: 'Thrown in 20 ft increments. 1d8 fire, 1 persistent fire, 1 splash.' },
  'acid-flask': { id: 'acid-flask', name: 'Acid Flask', price: 3, bomb: { dice: '1', type: 'acid', splash: 1, persistent: '1d6' }, desc: 'Thrown in 20 ft increments. 1 acid, 1d6 persistent acid, 1 splash.' },
};

export const STARTING_GOLD = 15;
