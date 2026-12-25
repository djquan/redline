import { BOONS } from '../rules/boons';
import { setOf } from '../rules/sets';
import type { Build } from '../rules/character';
import { type Find, gear, quality, SLOTS } from './pack';
import type { Tale } from './world';

export interface Suggestion { hero: Build; items: Find[] }

/** Place restricted finds first. Reconsider matches after each piece so a pair can go together. */
export function suggest(tale: Tale, party: Build[]): Suggestion[] {
  const equipped = { ...tale.equipped };
  const spare = (tale.pack ?? []).filter(item => !equipped[item.id]);
  const owners = Object.values(equipped);
  const open = party.map(hero => ({
    hero, items: [] as Find[], slots: SLOTS - owners.filter(id => id === hero.id).length,
    load: gear(tale, hero),
  })).filter(s => s.slots > 0);
  while (spare.length) {
    const options = spare.flatMap(item => {
      const boon = BOONS[item.id]!, set = setOf(item.id);
      const candidates = open.filter(({ load, slots }) => slots && !load.fixed.includes(item.id) && boon.fits(load.c))
        .map(slot => {
          const { fixed, worn, sets, c } = slot.load;
          const pair = set && !sets.includes(set) && [...fixed, ...worn].some(id => set.pieces.includes(id));
          return { slot, pair: Number(pair), fit: boon.suits(c) };
        }).sort((a, b) => b.pair - a.pair || b.fit - a.fit || b.slot.slots - a.slot.slots);
      const best = candidates[0];
      return best ? [{ item, ...best, choices: candidates.length }] : [];
    });
    const pick = options.sort((a, b) => a.choices - b.choices || b.pair - a.pair ||
      Number(!!b.item.stamp) - Number(!!a.item.stamp) ||
      Number(quality(b.item.id) === 'Rare') - Number(quality(a.item.id) === 'Rare'))[0];
    if (!pick) break;
    const { slot, item } = pick;
    slot.items.push(item);
    slot.slots--;
    equipped[item.id] = slot.hero.id;
    slot.load = gear({ ...tale, equipped }, slot.hero);
    spare.splice(spare.indexOf(item), 1);
  }
  return open.filter(s => s.items.length).map(({ hero, items }) => ({ hero, items }));
}
