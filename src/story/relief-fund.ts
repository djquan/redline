import { BOONS } from '../rules/boons';
import { SeededRng } from '../rules/core';
import { stampText } from '../rules/stamps';
import { setOf } from '../rules/sets';
import type { Director } from './director';
import { type Find, quality, spoils } from './pack';
import type { World } from './world';

export function journeyStock(w: World, salt: string[]) {
  const route = w.tale.flags.filter(f => f.startsWith('punch-') || f.startsWith('city-'));
  const ticket = [w.you.name, w.you.cls, w.tale.ending, ...route, ...salt].join('/');
  let seed = 17;
  for (const letter of ticket) seed = (31 * seed + letter.codePointAt(0)!) | 0;
  return new SeededRng(seed);
}

/** A stable selection for this journey, independent of combat rolls and changes of outfit.
 * Each draw excludes the parcels already on the counter as well as returned finds. */
function stockFor(w: World, source: Find['source'], scene: string, count: number, salt: string[] = []) {
  const rng = journeyStock(w, salt), party = w.party(), stock: Find[] = [];
  const pack = [...(w.tale.pack ?? [])];
  for (let i = 0; i < count; i++) {
    const { chest, stamps } = spoils(rng, { ...w.tale, pack }, party, 0, source === 'Lost Property' ? true : 'river');
    if (!chest) break;
    const item: Find = { id: chest, stamp: stamps?.[chest], source, scene };
    stock.push(item);
    pack.push(item);
  }
  return stock;
}

export const unclaimed = (w: World) => stockFor(w, 'Lost Property', 'window', 3);
export const signalChest = (w: World) => stockFor(w, 'Signal chest', 'lock', 1,
  ['lock', ...w.tale.flags.filter(f => f.startsWith('spillway-'))])[0];
export const ferryChest = (w: World) => stockFor(w, 'Ferry chest', 'saucer', 1,
  ['saucer', ...w.tale.flags.filter(f => f.startsWith('tail-'))])[0];
export const millChest = (w: World) => stockFor(w, 'Mill chest', 'lowfell', 1,
  ['lowfell', ...w.tale.flags.filter(f => f.startsWith('pupil-') || f.startsWith('crew-'))])[0];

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
      await d.look({ x: 6.4, y: 5.8 }, 0.68, { acting: 'parcel-tag' });
      await d.say(null, 'Nico turns the tag over. On the back, thirty different attempts at the word “sincerely.”');
      return;
    }
  }
  w.flag('claimed-silver');
  w.earn(12);
  await d.say(null, 'Twelve silver pieces in a little twist of paper. Every one polished to a shine.');
}
