import type { Attack } from '../rules/creature';
import { CONDITIONS } from '../rules/creature';

/** Weapon traits that change what the player should do, and how. */
const TRAITS: Record<string, string> = {
  agile: 'later swings lose 4, not 5', finesse: 'uses Dexterity if it’s better', forceful: 'later hits hurt more', sweep: 'better against a second foe', backstabber: 'hurts more when the foe is off-guard',
  trip: 'can Trip without a free hand', shove: 'can Shove without a free hand', 'volley-30': '2 worse inside 30 feet', nonlethal: 'knocks out instead of killing',
};
export const traitWords = (a: Attack): string[] => a.traits.flatMap((t) => {
  if (TRAITS[t]) return [`${t[0]!.toUpperCase()}${t.split('-')[0]!.slice(1)}: ${TRAITS[t]}`];
  const deadly = /^deadly-(d\d+)$/.exec(t), thrown = /^thrown-(\d+)$/.exec(t);
  return deadly ? [`Deadly: criticals add a ${deadly[1]}`] : thrown && a.melee ? [`Thrown: up to ${+thrown[1]! * 2} feet`] : [];
});

/** Spells out any condition a description mentions. */
export const conditionWords = (text: string): string[] => Object.entries(CONDITIONS).filter(([name]) => new RegExp(`\\b${name}\\b`, 'i').test(text)).slice(0, 2).map(([name, about]) => `${name[0]!.toUpperCase()}${name.slice(1)}: ${about}`);
