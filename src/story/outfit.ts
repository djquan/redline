import { BOONS } from '../rules/boons';
import { setOf } from '../rules/sets';
import type { Build } from '../rules/character';
import { type Find, equip, gear, lostSet, quality, replacements, SLOTS } from './pack';
import type { Tale } from './world';

const rank = { Uncommon: 0, Rare: 1, Masterwork: 2 };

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
          // Prefer completing a set immediately, then opening a pair the
          // same person can wear. A rare singleton can still take a spare slot.
          let pair = 0;
          if (set && !sets.includes(set)) {
            if ([...fixed, ...worn].some(id => set.pieces.includes(id))) pair = 2;
            else if (slot.slots >= 2 && spare.some(({ id }) => id !== item.id &&
              set.pieces.includes(id) && !fixed.includes(id) && BOONS[id]!.fits(c))) pair = 1;
          }
          return { slot, pair, fit: boon.suits(c) };
        }).sort((a, b) => b.pair - a.pair || b.fit - a.fit || b.slot.slots - a.slot.slots);
      const best = candidates[0];
      return best ? [{ item, ...best, choices: candidates.length }] : [];
    });
    const pick = options.sort((a, b) => a.choices - b.choices || b.pair - a.pair ||
      Number(!!b.item.stamp) - Number(!!a.item.stamp) ||
      rank[quality(b.item.id)] - rank[quality(a.item.id)])[0];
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

export interface SetMatch {
  partner: string;
  replace?: string[];
  losses?: string[];
  trade?: string;
}

/** Name only replacements that actually activate this set. A keepsake can
 * leave both shared slots free to swap, a worn partner needs to stay put. */
export function setMatch(tale: Tale, hero: Build, id: string, holder?: Build, load = gear(tale, hero)): SetMatch | undefined {
  const set = setOf(id);
  if (!set || tale.equipped?.[id] === hero.id || load.sets.includes(set) || load.fixed.includes(id)) return;
  const partner = [...load.fixed, ...load.worn].find(key => set.pieces.includes(key));
  if (!partner || !BOONS[id]!.fits(load.c)) return;
  const trial = { ...tale, equipped: { ...tale.equipped } };
  if (equip(trial, hero, id) && gear(trial, hero).sets.includes(set)) return { partner };
  const choices = replacements(tale, hero, id, holder).filter(({ out, equipped }) =>
    out.id !== partner && gear({ ...tale, equipped }, hero).sets.includes(set));
  if (!choices.length) return;
  const safe = choices.filter(choice => !lostSet(load, choice.out.id));
  const trade = safe.find(choice => choice.trade?.both)?.out.id;
  if (safe.length) return { partner, replace: safe.map(choice => choice.out.id), ...(trade && { trade }) };
  const losses = new Set(choices.map(choice => lostSet(load, choice.out.id)!.name));
  return { partner, replace: choices.map(choice => choice.out.id), losses: [...losses] };
}

export function pairings(tale: Tale, party: Build[], id: string) {
  const holder = party.find(b => b.id === tale.equipped?.[id]);
  return party.flatMap(hero => {
    const match = setMatch(tale, hero, id, holder);
    return match ? [{ hero, ...match }] : [];
  });
}
