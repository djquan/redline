import type { Attack } from '../rules/creature';
import { CONDITIONS } from '../rules/creature';

// Paired weapons still have separate attack IDs for Twin Takedown and saved commands.
// Only hide the second button when both hands make the same strike.
export function pairedCopy(a: Attack, attacks: Attack[]) {
  if (a.hand !== 'off' || a.reload) return false;
  const id = a.id.replace(/^off:/, 'main:');
  const main = attacks.find(m => m.id === id && m.hand === 'main');
  if (!main) return false;
  const stats = ({ id: _id, hand: _hand, ...rest }: Attack) => rest;
  return JSON.stringify(stats(main)) === JSON.stringify(stats(a));
}

/** Weapon traits that change what the player should do, and how. */
const TRAITS: Record<string, string> = {
  agile: 'later swings lose 4, not 5', finesse: 'uses Dexterity if it’s better', forceful: 'later hits hurt more', sweep: 'better against a second foe', backstabber: 'hurts more when the foe is off-guard',
  trip: 'can Trip without a free hand', shove: 'can Shove without a free hand', nonlethal: 'knocks out instead of killing',
};
export const traitWords = (a: Attack, stance: boolean): string[] => a.traits.flatMap((t) => {
  if (t === 'volley-30') return [stance ? 'Point Blank ignores volley' : 'Volley · −2 to hit within 30 ft'];
  if (TRAITS[t]) return [`${t[0]!.toUpperCase()}${t.split('-')[0]!.slice(1)}: ${TRAITS[t]}`];
  const deadly = /^deadly-(d\d+)$/.exec(t), thrown = /^thrown-(\d+)$/.exec(t);
  return deadly ? [`Deadly: criticals add a ${deadly[1]}`] : thrown && a.melee ? [`Thrown · ${thrown[1]} ft increments`] : [];
});

/** Spells out any condition a description mentions. */
export const conditionWords = (text: string): string[] => Object.entries(CONDITIONS).filter(([name]) => new RegExp(`\\b${name}\\b`, 'i').test(text)).slice(0, 2).map(([name, about]) => `${name[0]!.toUpperCase()}${name.slice(1)}: ${about}`);
