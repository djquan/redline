import { boosted, parseDice, signed } from './core';
import type { Encounter, Flow } from './encounter';
import type { Attack, Creature } from './creature';
import type { SpellForm } from './data/spells';
import { castingLevel, spellRank } from './progression';

export function surgeDice(level: number) {
  const rank = spellRank(level);
  return rank >= 9 ? '3d6' : rank >= 5 ? '2d6' : '1d6';
}

export const surgeSummary = (c: Creature) => `Weapon Surge · +${surgeDice(castingLevel(c))} spirit`;

export function surgeText(level: number, weapon = 'one held weapon') {
  return `Your next Strike with ${weapon} before your next turn gains +1 status to hit and +${surgeDice(level)} spirit damage.`;
}

export function weaponName(c: Creature, weapon: Attack) {
  if (!c.attacks.some(a => a.hand !== weapon.hand && a.name === weapon.name)) return weapon.name;
  return (weapon.hand === 'main' ? 'Main ' : 'Off-hand ') + weapon.name.toLowerCase();
}

export type WeaponHand = 'main' | 'off';

export function heldWeapon(c: Creature, hand: WeaponHand) {
  return c.attacks.find(a => a.hand === hand && !a.traits.includes('unarmed') && !a.bomb && !a.id.endsWith(':thrown'));
}

export function surgeForms(c: Creature, base: SpellForm): SpellForm[] {
  const weapons = [heldWeapon(c, 'main'), heldWeapon(c, 'off')].filter(a => !!a);
  if (!weapons.length) return [base];
  return weapons.map(weapon => ({ ...base, weapon, label: weaponName(c, weapon) }));
}

export function chargedWeapon(c: Creature) {
  // Both sets can contain a main-hand weapon with the same ID.
  const weapon = c.effects.find(f => f.id === 'weapon-surge')?.weapon;
  return weapon && c.attacks.includes(weapon) ? weapon : undefined;
}

export function usesWeapon(weapon: Attack, attack: Attack) {
  return attack.id === weapon.id || attack.id === weapon.id + ':thrown';
}

export function runicPower(level: number) {
  const rank = spellRank(level);
  return rank >= 9 ? 3 : rank >= 6 ? 2 : 1;
}

export function runicText(level: number) {
  const power = runicPower(level);
  return `Touch one weapon held by you or a friend. For 10 rounds it gains +${power} item to hit and rolls at least ${power + 1} weapon dice.`;
}

export function runicForms(e: Encounter, c: Creature, base: SpellForm): SpellForm[] {
  const main = { ...base, runicHand: 'main' as const, label: 'Main hand' };
  return e.creatures.some(x => x.side === c.side && !x.dead && heldWeapon(x, 'off'))
    ? [main, { ...base, runicHand: 'off', label: 'Off hand' }] : [main];
}

export function runeOn(c: Creature, attack: Attack) {
  if (attack.hand === 'body' || attack.bomb) return;
  return c.effects.find(f => f.rune && f.weapon && c.attacks.includes(f.weapon) && usesWeapon(f.weapon, attack));
}

export const runicCount = (count: number, power: number) => power ? Math.max(count, power + 1) : count;

export function runicDice(attack: Attack, power: number) {
  if (!power) return attack.dice;
  const count = parseDice(attack.dice).count;
  const extra = runicCount(count, power) - count;
  return extra > 0 ? boosted(attack.dice, { dice: extra }) : attack.dice;
}

export function runicPreview(caster: Creature, target: Creature, hand: WeaponHand) {
  const a = heldWeapon(target, hand)!;
  const power = runicPower(castingLevel(caster)), old = runeOn(target, a)?.rune ?? 0;
  const name = weaponName(target, a), dice = runicDice(a, power), before = runicDice(a, old);
  if (old === power) return `${name} already has a +${power} rune. Refresh to 10 rounds. Bonuses won’t stack.`;
  const hit = `${signed(a.bonus + old)} → ${signed(a.bonus + power)} to hit`;
  const damage = before === dice ? `Keeps ${dice}` : `${before} → ${dice}`;
  return `${name} · ${hit}. ${damage} ${a.type}. Lasts 10 rounds.`;
}

export function* enchantWeapon(e: Encounter, caster: Creature, target: Creature, hand: WeaponHand): Flow {
  const weapon = heldWeapon(target, hand)!;
  const rune = runicPower(castingLevel(caster)), dice = runicDice(weapon, rune);
  const name = weaponName(target, weapon);
  const about = `+${rune} item bonus to hit. ${dice} ${weapon.type}.`;
  e.apply(target, { id: 'runic-weapon', source: caster.id, name: 'Runic Weapon', good: true, weapon, rune, about,
    expires: { when: 'start', who: caster.id, turns: 10 } });
  yield e.log(`${target.name} gains a +${rune} rune on ${name}`, 'magic', `${dice} ${weapon.type} · 10 rounds`);
  yield e.float(target, `${name} +${rune}`, 'good');
}
