import { BOONS } from '../rules/boons';
import { type Present, stock } from './gifts';
import { setOf } from '../rules/sets';
import { STAMPS, stampText, type Stamp } from '../rules/stamps';
import type { Director } from './director';
import { lastFare } from './meter';
import { only } from './people';
import { type Find, gear, lostSet, returnValue } from './pack';
import { CHANGE, RECEIPTS } from './receipts';
import { TOLL_NOTICE } from './toll';
import { buildOf, firstName, type Mate, type World } from './world';

const TAXI = 25;
const CAB = { x: 18.15, y: 5.65 };
const FEE = 8;
const PRESSES: [Stamp, Stamp][] = [['dawn', 'sprint'], ['porter', 'cargo'], ['hush', 'aid']];

function label(w: World, item: Find, offer: 'list' | 'return' | 'stamp') {
  const owner = w.tale.equipped?.[item.id];
  const mate = w.mates.find(m => m === owner);
  const name = mate ? firstName(mate) : 'you';
  const where = owner ? 'Worn by ' + name : setOf(item.id)!.name;
  const base = where + (item.stamp ? ' · ' + STAMPS[item.stamp].name : '');
  if (!owner || offer === 'stamp') return base;
  const loss = lostSet(gear(w.tale, w.grown(mate ? buildOf(mate) : w.you)), item.id);
  if (!loss) return base;
  if (offer === 'list') return base + ' · Breaks ' + loss.name;
  return (mate ? name + ' loses ' : 'You lose ') + loss.name + ' · ' + loss.text;
}

function keepsakeHint(w: World, id: string, friend?: Mate) {
  const set = setOf(id)!;
  const { worn, fixed, sets } = gear(w.tale, w.grown(friend ? buildOf(friend) : w.you));
  if (sets.includes(set)) return set.name + ' already active';
  const partner = [...worn, ...fixed].find(key => set.pieces.includes(key));
  return partner ? 'Completes ' + set.name + ' with ' + BOONS[partner]!.name + ' · ' + set.text : set.name;
}

export const parcelWaiting = (w: World) => w.has('returned-token') && !w.has('chocolate-coin');

async function change(d: Director, w: World, withReceipt = false) {
  w.flag('chocolate-coin');
  w.did('The child sent you a chocolate coin in exchange for the Lucky Token.');
  await d.look(CAB, 0.55, { acting: 'chocolate-coin' });
  const opening = withReceipt ? 'A coin drops into the tray.' : 'Inside the parcel, a coin.';
  await d.say(null, `${opening} Same tiny tooth mark as the Lucky Token. This time the gold peels off. On a scrap of school paper, “${CHANGE}”`);
}

/** Keep the item IDs in the choices even if the player changes outfits while the cab is open. */
async function handIn(d: Director, w: World, night: number, items: Find[]) {
  const pick = await d.choose(null, 'One return per night. The meter offers a reward for each lost item. Pick one to see the details.', [
    ...items.map(f => ({ id: f.id, text: BOONS[f.id]!.name + ' · ' + returnValue(f) + ' silver', gearHint: () => label(w, f, 'list'), stamp: f.stamp })),
    { id: 'back', text: 'Keep everything.' },
  ]);
  const item = items.find(f => f.id === pick.id);
  if (!item) return;
  const { id, stamp } = item, { name, text } = BOONS[id]!, value = returnValue(item);
  const reply = await d.choose(null, `${name}. ${text}${stamp ? ' ' + stampText(stamp) : ''} If you return it, it leaves the party for good, even if someone’s wearing it.`, [
    { id: 'back', text: 'Keep it.' },
    { id: 'return', text: `Return ${name} for ${value} silver.`, gearHint: () => label(w, item, 'return'), stamp: item.stamp },
  ]);
  if (reply.id !== 'return') return;
  delete w.tale.equipped?.[id];
  w.tale.pack = items.filter(f => f !== item);
  w.flag('returned-' + id);
  w.flag('taxi-return-' + night);
  w.earn(value);
  w.did(`You returned ${name} through the taxi. The owner sent ${value} silver and a note.`);
  const note = RECEIPTS[id]!;
  await d.look(CAB, 0.55, { acting: { receipt: id, silver: value, note, stamp } });
  await d.say(null, `In pencil on the receipt for ${name}, “${note}”`);
  if (night === 2 && parcelWaiting(w)) await change(d, w, true);
}

async function press(d: Director, w: World, night: number, items: Find[]) {
  const pick = await d.choose(null, 'The glove box folds out into a little brass press. Pick a find to see tonight’s two stamps. You can stamp one item each night.', [
    ...items.map(f => ({ id: f.id, text: BOONS[f.id]!.name, gearHint: () => label(w, f, 'stamp') })),
    { id: 'back', text: 'Close the press.' },
  ]);
  const item = items.find(f => f.id === pick.id);
  if (!item) return;
  const name = BOONS[item.id]!.name, inks = PRESSES[night]!;
  const press = `stamp-press:${item.id}` as const;
  await d.showObject(press, true);
  const choice = await d.choose(null, `${name}. A stamp adds a permanent bonus for whoever wears it. You have ${w.tale.silver} silver.`, [
    { id: 'back', text: 'Keep the silver.' },
    ...inks.map(id => ({ id, stamp: id, text: STAMPS[id].text, why: STAMPS[id].name + ' · ' + FEE + ' silver' })),
  ]);
  const stamp = inks.find(id => id === choice.id);
  if (!stamp) { await d.showObject(press, false); return; }
  item.stamp = stamp;
  w.flag('taxi-press-' + night);
  w.earn(-FEE);
  w.did(`The taxi stamped ${name}. ${stampText(stamp)}`);
  await d.showObject(press, true);
  await d.say(null, `Clack. A thumbprint of orange ink dries on ${name}. ${stampText(stamp)}`);
  await d.showObject(press, false);
}

export async function taxi(d: Director, w: World, night: 0 | 1 | 2) {
  await d.look(CAB, 0.55);
  if (parcelWaiting(w)) await change(d, w);
  const fits = stock(w, night);
  const gifts = w.mates.map(friend => ({ friend, items: stock(w, night, friend) })).filter(g => g.items.length);
  const first = w.once('taxi');
  let offer = !w.has(`fare-${night}`);
  let greeting = first && offer
    ? 'No horse. A slot for silver. Inside, little red numbers tick up. $214.75. $215.00.'
    : 'The taxi has kept its engine running for you. The slot is waiting.';
  if (first && night === 0) {
    w.flag('toll-notice');
    greeting = `No horse. The meter ticks. $214.75. $215.00. Under the wiper, “${TOLL_NOTICE}”`;
  }
  for (;;) {
    const items = w.tale.pack ?? [], plain = items.filter(item => !item.stamp);
    const pay = await d.choose(null, greeting, [
      ...only((fits.length > 0 || gifts.length > 0) && w.tale.silver >= TAXI, { id: 'pay', text: `Browse keepsakes. ${TAXI} silver each. You have ${w.tale.silver}.` }),
      ...only(items.length > 0 && !w.has('taxi-return-' + night), { id: 'lost', text: 'Return a find for silver.', why: 'Check rewards first' }),
      ...only(plain.length > 0 && w.tale.silver >= FEE && !w.has('taxi-press-' + night), { id: 'press', text: 'Stamp a find for ' + FEE + ' silver.', why: PRESSES[night]!.map(id => STAMPS[id].name).join(' or ') }),
      ...only(offer, { id: 'meter', text: 'Play Last Fare for free. Win 10 silver.' }),
      ...only(!w.has('carrot'), { id: 'carrot', text: 'Offer it a carrot.', check: { skill: 'nature' as const, dc: 13 } }),
      { id: 'no', text: 'Leave it to its counting.', ...(w.tale.silver < TAXI && { why: `You have ${w.tale.silver} of ${TAXI} silver for a keepsake` }) },
    ]);
    greeting = 'The meter ticks over. The back seat is still warm.';
    if (pay.id === 'lost') { await handIn(d, w, night, items); continue; }
    if (pay.id === 'press') { await press(d, w, night, plain); continue; }
    if (pay.id === 'meter') {
      await lastFare(d, w, night);
      offer = false;
      continue;
    }
    if (pay.id === 'carrot') { w.flag('carrot'); await d.say(null, pay.passed ? 'The carrot is accepted, somewhere under the hood. The box goes down by a quarter. You both pretend that didn’t happen.' : 'It looks at the carrot. The box reads $215.25.'); return; }
    if (pay.id === 'no') return;
    await d.say(null, ([
      'The back door swings open by itself. The seat is covered in things that people have left behind. It seems to be offering.',
      'The back door opens. Somebody’s laid the lost property out in neat rows, lightest to heaviest. A little notice says EXACT CHANGE.',
      'The back door opens one last time. Just a few things left on the seat. There’s a clean patch in the dust where a small hand has been.',
    ] as const)[night]);
    for (;;) {
      const pick = await d.choose(null, `Choose one for ${TAXI} silver. A keepsake stays with its owner and takes no pack slot.`, [
        ...fits.map(id => ({ id, text: `${BOONS[id]!.name}. ${BOONS[id]!.text}`, gearHint: () => keepsakeHint(w, id) })),
        ...only(gifts.length > 0, { id: 'gift', text: 'Browse for a friend.', why: 'Choose who gets the keepsake' }),
        { id: 'back', text: 'Close the door. Keep your silver.' },
      ]);
      if (pick.id === 'back') break;
      if (pick.id !== 'gift') {
        w.earn(-TAXI); w.flag(`taxi-${night}`); w.flag(`bought-${pick.id}`);
        w.find(w.you.id, pick.id, BOONS[pick.id]!.name);
        w.did(`You bought ${BOONS[pick.id]!.name} from the taxi for ${TAXI} silver.`);
        return;
      }
      const gift = await chooseGift(d, w, gifts);
      if (!gift) continue;
      const { friend, id } = gift;
      w.earn(-TAXI); w.flag(`taxi-${night}`); w.flag(`gift-${friend}-${id}`);
      w.find(friend, id, BOONS[id]!.name);
      w.did(`You gave ${firstName(friend)} the ${BOONS[id]!.name} from the taxi. It cost ${TAXI} silver.`);
      return gift;
    }
  }
}

async function chooseGift(d: Director, w: World, gifts: { friend: Mate; items: Present[] }[]) {
  for (;;) {
    const tag = await d.choose(null, 'A little paper tag slides out of the meter. Who’s it for?', [
      ...gifts.map(({ friend, items }) => ({
        id: 'for-' + friend, text: buildOf(friend).name,
        why: (w.along(friend) ? '' : 'In camp · ') + (items.length === 1 ? '1 keepsake' : items.length + ' keepsakes'),
      })),
      { id: 'back', text: 'Go back to the shelf.' },
    ]);
    const recipient = gifts.find(g => tag.id === 'for-' + g.friend);
    if (!recipient) return;
    const { friend, items } = recipient, name = firstName(friend);
    const box = await d.choose(null, `A gift for ${name}. Spend ${TAXI} silver on one keepsake. It stays with ${name}, even in camp.`, [
      ...items.map(id => ({ id, text: `${BOONS[id]!.name}. ${BOONS[id]!.text}`, gearHint: () => keepsakeHint(w, id, friend) })),
      { id: 'back', text: 'Choose someone else.' },
    ]);
    const id = items.find(key => key === box.id);
    if (id) return { friend, id };
  }
}
