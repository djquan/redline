import { BOONS } from '../rules/boons';
import { MASTERWORKS } from '../rules/masterworks';
import { SETS } from '../rules/sets';
import { STAMPS } from '../rules/stamps';
import type { Director } from './director';
import { foundBefore, gear, SHARED_FINDS, quality } from './pack';
import { journeyStock } from './relief-fund';
import { buildOf, type World } from './world';

const PRICE = 60;
const dies = ['sprint', 'hush'] as const;

/** Keep the offer stable while the player moves gear. Test both pieces against
 * permanent talents and keepsakes, including those of riders sitting out. */
export function matchingPairs(w: World) {
  const { tale } = w;
  const rng = journeyStock(w, ['pairs']);
  const riders = [w.you, ...w.mates.map(buildOf)].map(b => {
    const hero = w.grown(b);
    return { hero, ...gear({ ...tale, equipped: {} }, hero) };
  });
  return SETS.flatMap(set => {
    const stock = set.pieces.flatMap(id => {
      const from = MASTERWORKS[id]?.from ?? 1;
      if (from === 'river' || from > tale.level || !SHARED_FINDS.includes(id) || foundBefore(tale, id)) return [];
      for (const { hero, c, fixed } of riders) {
        if (!BOONS[id]!.fits(c)) continue;
        const match = fixed.find(key => set.pieces.includes(key)) ?? tale.pack?.find(f =>
          set.pieces.includes(f.id) && BOONS[f.id]!.fits(c))?.id;
        if (match) return [{ id, set, hero, match }];
      }
      return [];
    });
    return stock.length ? [stock[Math.floor(rng.next() * stock.length)]!] : [];
  });
}

export async function gloveBox(d: Director, w: World, pairs: ReturnType<typeof matchingPairs>) {
  await d.look({ x: 17.47, y: 4.6 }, 0.47);
  const purse = w.tale.silver;
  for (;;) {
    await d.showObject('sock-board', true);
    const pick = await d.choose(null, `The taxi has a new sign. “Odd socks our specialty.” It’s found matches for your gear. Pick one to inspect. One sale, ${PRICE} silver. You have ${purse}.`, [
      ...pairs.map(({ id, match, set }) => ({ id: 'pair-' + id, text: BOONS[id]!.name, why: set.name + ' · Pairs with ' + BOONS[match]!.name })),
      { id: 'pairs-leave', text: 'Close the glove box.' },
    ]);
    await d.showObject('sock-board', false);
    const offer = pairs.find(p => pick.id === 'pair-' + p.id);
    if (!offer) break;
    const { id, match, set, hero } = offer;
    const press = `stamp-press:${id}` as const;
    const { name, text } = BOONS[id]!;
    await d.showObject(press, true);
    const wearer = hero.id === w.you.id ? 'You' : hero.name;
    const note = purse < PRICE ? `You’re ${PRICE - purse} silver short. Come back if you earn more.` : `Choose a stamp to buy it. You’ll have ${purse - PRICE} left.`;
    const reply = await d.choose(null, `${name} · ${quality(id)}. ${text} ${wearer} can wear it with ${BOONS[match]!.name} for ${set.name}. ${set.text} ${note}`, [
      { id: 'pairs-back', text: 'Keep looking.' },
      ...(purse < PRICE ? [] : dies.map(stamp => ({
        id: 'pair-' + stamp, stamp, text: STAMPS[stamp].text, why: `Buy · ${PRICE} silver · ${STAMPS[stamp].name}`,
      }))),
    ]);
    const stamp = dies.find(key => reply.id === 'pair-' + key);
    if (stamp) {
      w.earn(-PRICE);
      w.openChest({ id, source: 'Matching pairs', stamp, scene: 'siding' });
      w.did(`You bought ${name} from the taxi. Wear it with ${BOONS[match]!.name} for ${set.name}.`);
      await d.showObject(press, true);
      await d.say(null, 'The press comes down twice. Once on your purchase and once on the end of your sleeve. The marks match.');
    }
    await d.showObject(press, false);
    if (stamp) break;
  }
}
