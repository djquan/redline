import { BOONS } from '../rules/boons';
import { SeededRng } from '../rules/core';
import { stampText } from '../rules/stamps';
import { setOf } from '../rules/sets';
import type { Director } from './director';
import { type Find, quality, spoils } from './pack';
import type { World } from './world';

/** A stable selection for this journey, independent of combat rolls and changes of outfit.
 * Each draw excludes the parcels already on the counter as well as returned finds. */
export function unclaimed(w: World) {
  const route = w.tale.flags.filter(f => f.startsWith('punch-') || f.startsWith('city-'));
  const ticket = [w.you.name, w.you.cls, w.tale.ending, ...route].join('/');
  let seed = 17;
  for (const letter of ticket) seed = (31 * seed + letter.codePointAt(0)!) | 0;
  const rng = new SeededRng(seed), party = w.party(), stock: Find[] = [];
  const pack = [...(w.tale.pack ?? [])];
  for (let i = 0; i < 3; i++) {
    const { chest, stamps } = spoils(rng, { ...w.tale, pack }, party, 0, true);
    if (!chest) break;
    const item: Find = { id: chest, stamp: stamps?.[chest], source: 'Lost Property', scene: 'window' };
    stock.push(item);
    pack.push(item);
  }
  return stock;
}

export async function chooseParcel(d: Director, w: World) {
  const stock = unclaimed(w);
  if (stock.length) {
    for (;;) {
      const pick = await d.choose(null, 'The drivers’ relief fund. Take one parcel or the travel allowance. You can check the contents first.', [
        ...stock.map(f => ({
          id: 'parcel-' + f.id, text: BOONS[f.id]!.name, stamp: f.stamp,
          why: [quality(f.id), setOf(f.id)?.name].filter(Boolean).join(' · '),
        })),
        { id: 'allowance', text: 'Take 12 silver.' },
      ]);
      const item = stock.find(f => pick.id === 'parcel-' + f.id);
      if (!item) break;
      const boon = BOONS[item.id]!;
      const take = await d.choose(null, [boon.name + '.', boon.text, item.stamp && stampText(item.stamp)].filter(Boolean).join(' '), [
        { id: 'compare', text: 'Look at the others.' },
        { id: 'take-parcel', text: 'Pack ' + boon.name + '.', why: 'Equip it from the Pack' },
      ]);
      if (take.id === 'compare') continue;
      w.openChest(item);
      w.flag('claimed-parcel');
      w.did('You brought ' + boon.name + ' back from the Night Window.');
      await d.say(null, 'Nico turns the tag over. On the back, thirty different attempts at the word “sincerely.”');
      return;
    }
  }
  w.flag('claimed-silver');
  w.earn(12);
  await d.say(null, 'Twelve silver pieces in a little twist of paper. Every one polished to a shine.');
}
