import { knotEntry } from './knot-book';
import { type Ledger, SECTIONS } from './kettle-book';
import { partyGame } from './playground';
import { cityPapers, type CityPicture } from './network-notes';
import { ticketText } from './plover';
import { paySlipWaiting, PAY_SLIP_CLUE } from './room-seven';
import { PIGEON_CLUE, pigeonWaiting } from './pigeon';
import { ENCLOSURES, LAST_WORD, UNDER_SEAT } from './enclosures';
import { inPhoto, photoBack, schoolBack } from './photograph';
import { streetNames } from './street-names';
import { chalkNote } from './blue-house';
import { requestedStop } from './request-stop';
import { RHYME } from '../world/ferry';
import { CHANGE, RECEIPTS } from './receipts';
import { TOLL_NOTICE } from './toll';
import { firstName, namesOf } from './companions';
import { type Recipe, recipeFor } from './recipes';
import { type Stamp, type Stamps, STAMPS, isStamp, validStamps } from '../rules/stamps';
import { MASTERWORKS } from '../rules/masterworks';
import { activeSets } from '../rules/sets';
import { BOONS, FINDS } from '../rules/boons';
import { toCreature, type Build } from '../rules/character';
import type { Creature } from '../rules/creature';
import type { Rng } from '../rules/core';
import { SCENES } from '../world/scenes';
import type { Tale, World } from './world';

export const SLOTS = 2;
const SOURCES = ['Battle', 'Thornwood chest', 'Crypt chest', 'Lost Property', 'Mill chest', 'Signal chest', 'Ferry chest', 'May Flowers', 'Suds on Eighth', 'The High Road', 'Matching pairs'] as const;
export type Find = { id: string; stamp?: Stamp; source: typeof SOURCES[number]; scene?: string };
export interface Spoils { drops: string[]; stamps?: Stamps; chest?: string; scene?: string }

export const carriesBadge = (t: Tale) => !t.flags.includes('motorman-badge') &&
  (t.flags.includes('badge') || t.flags.includes('badge-used'));

// A quest can also award a random find. Honor past returns and old saves with personal packs.
export function foundBefore(t: Tale, id: string) {
  return t.flags.includes('returned-' + id) || t.pack?.some(f => f.id === id) || Object.values(t.finds).some(ids => ids.includes(id));
}

/** Shared finds travel with the pack. A personal whistle stays with its owner. */
export function whistleForMilo(w: World) {
  if (w.has('returned-whistle')) return 'receipt';
  if (w.tale.pack?.some(item => item.id === 'whistle') ||
      [w.you.id, ...w.beside].some(id => w.tale.finds[id]?.includes('whistle'))) return 'whistle';
}

const pastVane = (tale: Tale) => tale.flags.includes('street-peace') || tale.flags.includes('street-blood') || tale.slain.includes('vane');

function atLostProperty(tale: Tale) {
  const has = (key: string) => tale.flags.includes(key);
  return (has('radio-line') || has('radio-air')) && !has('minute-kept') && !has('minute-returned') && !pastVane(tale) && !tale.ending;
}

export const crosswordWaiting = (tale: Tale) => tale.letter?.id === 'dark' && atLostProperty(tale) &&
  !['pane-passed', 'pike-light', 'pike-steps'].some(key => tale.flags.includes(key));
export const gloveWaiting = (tale: Tale) => tale.letter?.id === 'open' && atLostProperty(tale) &&
  !tale.flags.includes('fox-passed') && !tale.flags.includes('fox-drawer');

interface RecipeCard {
  id: Recipe['id'];
  by: string;
  method: string;
  improvement?: string;
  dedication?: string;
}

/** These descriptions only reveal what the party has learned so far. */
export function storyItems(tale: Tale) {
  const has = (key: string) => tale.flags.includes(key);
  const items: { icon: string; ledger?: Ledger; picture?: 'thread' | 'pool' | 'birthday' | 'school' | 'street' | 'flagman' | 'snails' | CityPicture; dish?: RecipeCard; game?: ReturnType<typeof partyGame>; name: string; text: string }[] = [];
  if (tale.ledger) items.push({ icon: 'ledger', ledger: tale.ledger, name: 'The Kettle ledger', text: 'After closing · The night of the 8:47' });
  if (has('snail-solved')) items.push({ icon: 'route', picture: 'snails', name: 'Snail transfer',
    text: (has('snail-express') ? 'Three moves. Express service.' : 'Local service. Stops on request.') +
      (has('snail-conductor') ? ' Conductor, one Tin Snail.' : '') +
      (has('party-nico') ? ' Good for one return trip across the puddle.' : 'Two silver spirals. Show Nico at the party.') });
  items.push(...cityPapers(tale));
  if (has('blue-whistle')) items.push({ icon: 'blue-record', name: 'Blue record · Come Home, Clancy',
    text: has('clancy-home') ? 'Clancy knew the call. Two square paw prints on the sleeve.' : 'Two short whistles and a long one. You can hear metal paws on the stairs.' });
  if (has('blue-waltz') && !has('waltz-home')) items.push({ icon: 'blue-record', name: 'Blue record · First Dance',
    text: 'Vera and Imogen’s wedding waltz. You promised to keep it safe. The needle skips near the end.' });
  if (has('yellow-dot')) items.push({ icon: 'paper-dot', name: has('dog-post') ? 'Two paper dots' : 'Yellow paper dot',
    text: has('dog-post') ? 'One from the ticket, one from the order at Mile Zero. You keep them in separate pockets, just in case.'
      : 'The bit a ticket hound punched out of your fare. A smear of machine oil on the back. Show it to a hound if you need a favor.' });
  if (has('ada-ticket')) items.push({ icon: 'note', name: 'Ada’s lunch tin', text: ticketText(tale) });
  if (has('half-key')) items.push({ icon: 'front-key', name: 'Key from below', text: 'Pip found this in the earth at the Siding. The teeth match the holes in Ada’s tickets.' });
  if (has('sow-siding') || has('sow-train')) items.push({
    icon: 'note', name: 'An’s seed packet',
    text: has('sow-siding') ? 'The first green shoots of barley came up between the tiles at the Siding.'
      : has('seed-delivered') ? 'An passed the barley down the car to the man with the geranium.'
      : 'Envelopes for the passengers on the last train. Each one says “To whoever gets off here.”',
  });
  if (has('inside-collar') || has('outside-collar')) {
    const signed = has('stone-back') ? `“Still here. ${tale.letter?.to}.” ` : '';
    const side = has('inside-collar') ? 'inside' : 'outside';
    const onAir = has('stone-air') ? 'Eighteen passengers heard you read it aloud. ' : '';
    const sent = has('radio-line') || has('radio-air');
    const line = sent ? `Mr Saye is stitching Silas’s name on the ${side} of his collar.`
      : `Third week of the wash. Ask Mr Saye to sew “Silas” on the ${side} of the collar.`;
    items.push({ icon: 'blue-stone', name: 'River stone', text: signed + onAir + line });
  }
  if (has('won-ribbon') || has('shared-ribbon')) items.push({
    icon: 'knots', name: 'Orange ribbon', text: has('won-ribbon') ? 'Ada pinned it to your coat after the ring toss. The safety pin is still open.'
      : 'You and Ada tied at ring toss. A grass stain at each end from the victory lap.',
  });
  const game = partyGame(tale);
  if (game) items.push({ icon: 'note', game, name: 'Game rules · ' + game.title,
    text: 'Ada Bell, in pencil on a scorecard. “' + game.rule + '” You played with the ' + game.tool + '.' });
  if (has('class-photo')) items.push({
    icon: 'photo', picture: 'school', name: 'Room Nine',
    text: 'Nico saved a space in the front row. “' + schoolBack(tale).lines.join(' ') + '”',
  });
  if (has('ball-photo')) items.push({
    icon: 'photo', picture: 'birthday', name: 'Ada’s birthday',
    text: has('em-left') ? 'Em, Birdie, Ada and you. Niles took the picture.' : 'You, Ada, Birdie and Em. Niles took the picture.',
  });
  if (has('mall-photo')) {
    const who = new Intl.ListFormat('en').format(inPhoto(tale).map(b => b.name));
    const ink = photoBack(tale)?.ink;
    const note = ink ? `${ink.from} wrote “${ink.message}”` + (has('photo-delivered') ? '' : ' June kept the other print.')
      : has('june-truth') || has('june-ahead') ? 'You’re carrying June’s copy to the train.' : 'June kept the other print.';
    items.push({ icon: 'photo', picture: 'pool', name: 'June’s photograph', text: `${who} by the Reflecting Pool. ${note}` });
  }
  const register = streetNames(tale);
  if (register.length) items.push({
    icon: 'register', picture: 'street', name: 'M Street register',
    text: has('street-margins') ? register.map(p => `${p.name} wrote “${p.note}”`).join(' ') : register.map(p => p.name).join(' · '),
  });
  const chalk = chalkNote(tale);
  if (chalk) items.push(chalk);
  for (const id of SHARED_FINDS) if (has('returned-' + id)) items.push({
    icon: id, name: 'Receipt · ' + BOONS[id]!.name, text: 'In pencil. “' + RECEIPTS[id] + '”',
  });
  if (has('orchard-post-key') || has('orchard-tie-line')) items.push({
    icon: 'mail', name: '14 Orchard Place', text: has('orchard-order')
      ? 'Kit’s envelope. Rita put the street back on the route. Gran’s home.'
      : 'Kit’s envelope bears a return stamp from Eckington Yard. Show Rita the address if you stop there.',
  });
  if (has('chocolate-coin')) items.push({
    icon: 'token', name: 'Chocolate coin', text: 'A little tooth mark in the gold foil. On a scrap of school paper, “' + CHANGE + '”',
  });
  if (has('flagman-print')) items.push({
    icon: 'photo', picture: 'flagman', name: 'Last train at Low Fell',
    text: has('empty-print') ? 'The track clearer took the man out of your print. He lived to sign the order.'
      : 'A copy of Linn’s glass negative. A man with his hand up, just ahead of the train.',
  });
  if (tale.aid && has('two-knots')) {
    const { healer, patient } = tale.aid;
    const here = [healer, patient].filter(m => ['camp', 'along'].includes(tale.bonds[m].standing));
    const kept = has('knot-held') ? `${firstName(patient)} kept ${firstName(healer)} standing. ` : '';
    const survivor = here[0], missing = survivor === healer ? patient : healer;
    const message = has('knot-supper') ? `Em used the end of the thread to stitch two chairs together on the guest list. One for ${firstName(healer)}, one for ${firstName(patient)}.`
      : here.length === 2
      ? `Once a fight, if a hit would leave ${firstName(healer)} at half HP or less, ${firstName(patient)} prevents up to 4 damage. Stay within 10 feet and in sight. No reaction needed.`
      : survivor ? `${firstName(missing)} ${tale.bonds[missing].standing === 'dead' ? 'died' : 'left'}. ${firstName(survivor)} still wears the red thread.`
      : `Two lengths of red thread. ${namesOf([healer, patient])} tied each other’s knots.`;
    const memory = knotEntry(tale.aid, has);
    items.push({ icon: 'knots', ...(here.length === 2 && { picture: 'thread' as const }),
      name: here.length === 1 ? 'One Knot' : 'Two Knots', text: [kept + message, memory].filter(Boolean).join(' ') });
  }
  const recipe = recipeFor(tale);
  if (recipe) {
    const by = namesOf(recipe.cooks);
    const dedication = has('supper-shared') ? 'You shared the last helping by the fire.'
      : has('supper-served') ? (has('supper-marcus') ? 'For Marcus on the 8:47' : 'For Denise at the gate') : undefined;
    const dish: RecipeCard = {
      id: recipe.id, by, method: recipe.method,
      ...(has('supper-lesson') && { improvement: recipe.lesson }), ...(dedication && { dedication }),
    };
    const both = recipe.cooks.every(m => ['camp', 'along'].includes(tale.bonds[m].standing));
    const together = recipe.cooks.every(m => tale.bonds[m].standing === 'along');
    const text = [
      ...(!dish.improvement && !tale.ending ? ['Tend the fire on another night to add a note.'] : []),
      ...(both ? [
        together ? by + ' can use Make Room under Move.' : 'Bring ' + by + ' together to use Make Room under Move.',
        'Once a fight, trade squares within 10 feet for one action. No reactions. Your partner gets a +1 circumstance bonus to AC until your next turn.',
      ] : []),
    ].join(' ');
    items.push({ icon: 'recipe', dish, name: recipe.name, text });
    if (has('supper-packed') && !has('supper-served')) items.push({ icon: 'supper', name: 'A plate for ' + (has('supper-marcus') ? 'Marcus' : 'Denise'), text: 'Wrapped in cloth. “Still warm.”' });
  }
  if (has('violet-door')) items.push({ icon: 'umbrella', name: 'Thursday’s Passenger', text: has('forecast-delivered')
    ? 'Len read the note. Violet stayed on the platform to hold the door.'
    : '“It’s raining, Len. Your turn.” Pass Violet’s note to Len on the train. She’ll help hold the door.' });
  if (gloveWaiting(tale)) items.push({ icon: 'gloves', name: 'Dot’s drawing', text: 'A white scar shaped like a fishhook. Look in the Fox drawer at Lost Property.' });
  if (crosswordWaiting(tale)) {
    items.push({ icon: 'mail', name: 'Vic’s crossword', text: 'Look for fogged glass at Lost Property. One down has two answers.' });
  }
  if (has('pike-steps')) items.push({ icon: 'lantern', name: 'Pike’s lamp', text: has('oil-returned')
    ? 'Vane took the lamp and gave the order to fill it to the lip.'
    : pastVane(tale) ? 'An empty Warden’s lamp from the stairs under Thornwood.' : 'Show it to Vane on M Street. Ask her how much oil would have brought the watch home.' });
  if (has('watch-whistle') && !has('watch-returned')) items.push({ icon: 'watch', name: 'Coyle’s watch whistle', text: 'Two knocks and a scrape. Tern asked you to give this to the other Warden Coyle, the one who stayed behind.' });
  if (has('teach-maps') || has('teach-sums')) items.push({
    icon: 'note', name: 'Night school register',
    text: 'Tutor · Ilyrene Vash. First pupil · Ellis.' + (has('teach-maps') ? ' He marked a red seam at Lost Property.' : ' Fee paid · 50 silver.')
      + (has('sketch-pupil') ? ' Ellis signed his own smiling portrait.' : has('sketch-tutor') ? ' Ellis drew Professor Vash in her best hat.'
        : tale.level < 3 && !tale.ending ? ' Meet Ellis at the Siding on your second night, before you lie down.' : ''),
  });
  if (has('knows-map')) items.push({
    icon: 'route', name: 'Sketch of the red line',
    text: 'Glenmont at one end, Shady Grove at the other. Copied from the altar at Thornwood.'
      + (has('map-checked') ? ' The Tollkeeper carries a copy folded in three.' : '')
      + (has('vell-credit') ? ' After Vell signed the apology, you wrote ILYRENE VASH across the top.' : ''),
  });
  if (has('toll-notice') && !has('know-dead')) items.push({ icon: 'receipt', name: 'Notice from the taxi', text: TOLL_NOTICE +
    (has('riders-saved') ? ' Denise saw you help the people in the last car.' : '') });
  if (has('toll-receipt')) items.push({ icon: 'receipt', name: 'Toll receipt', text: has('rescue-fare') && tale.aid
    ? `RESCUE CREW · 50 silver for the whole party. ${namesOf([tale.aid.healer, tale.aid.patient])} signed on the same line.`
    : has('crew-fare') ? 'CREW · 50 silver for the whole party. Denise wrote your names underneath.'
    : 'PAID IN FULL. Half a page of close figures and a little drawing of a dog in the margin.' });
  if (has('town-ferry')) items.push({ icon: 'boat', name: 'Ferry stub', text: 'Passengers · TOLLGATE. Hob ran out of room for the E. Underneath he’s added, “Vane too.”' });
  else if (has('ferry-pass')) items.push({ icon: 'boat', name: 'Night ferry pass', text: has('ferry-crossed')
    ? 'A half-moon punched out of the corner. In the Tollkeeper’s own hand, “EVERYONE.”'
    : '“The lamplighter and all in their care cross free.” One crossing. There’s room for a whole town.' });
  else if (has('paper-boat')) items.push({ icon: 'boat', name: 'Paper boat', text: 'Three lamps by a long pool. A white needle of stone. “' + RHYME + '”' });
  const stop = requestedStop(tale);
  if (stop) items.push({ icon: 'moon', name: 'Request stop', text: stop + '. Six paper moons bought you an extra stop before Georgetown.' });
  if (has('red-sneaker')) items.push({ icon: 'sneaker', name: 'Red sneaker', text: 'One left shoe, with a streak of yellow paint on the sole. Take it back to the woman in green at Farragut North.' });
  if (has('red-collar')) items.push({ icon: 'collar', name: 'Red collar', text: 'BISCUIT. “If lost, find Milo. Reward.” You found it on a bench at Farragut North.' });
  if (has('biscuit-print')) items.push({ icon: 'paw', name: 'Paw print', text: 'One paw in purple ink on a station receipt. Milo has signed as a witness.' });
  if (has('biscuit-signed')) items.push({ icon: 'portrait', name: 'Milo and Biscuit’s drawing', text: 'Milo drew you both. Biscuit signed in purple. One short whistle for sit, two for shake.' });
  else if (has('biscuit-picture')) items.push({ icon: 'portrait', name: 'Milo’s drawing', text: 'You, on the back of a timetable. Biscuit comes up to your shoulder. She has all the medals.' });
  if (has('phone') && !has('phone-returned')) items.push(has('called-marcus')
    ? { icon: 'phone', name: 'Denise’s phone', text: 'A call from the 8:47. Bring the recording to Denise at Farragut North.' }
    : has('marcus')
    ? { icon: 'phone', name: 'Denise’s phone', text: 'Marcus sent the message at 8:47. Hold on to this for Denise until she has a hand free.' }
    : { icon: 'phone', name: 'Black glass from Thornwood', text: '8:47 · NO SERVICE. “Train’s being weird. Save me a plate.”' });
  if (has('keys')) items.push({ icon: 'ring', name: 'The Tollkeeper’s keys', text: has('badge-used')
    ? 'He pressed the ring into your hand when Pip returned the tin badge.'
    : 'Pip picked them up on the Mall. He insists that’s different from stealing.' });
  if (carriesBadge(tale)) items.push({ icon: 'relief', name: 'Tin relief badge', text: has('badge-used')
    ? 'The Tollkeeper pinned this on you before he walked into the pool. It says RELIEF.'
    : 'Pip took this off a nail in the toll-house when he was nine. It says RELIEF.' });
  if (!has('bell-front') && !has('bell-back-stair')) {
    const memory = has('bell-lodger') ? 'Bess gave you the small bed above the bakery.'
      : has('bell-partner') ? 'You paid for the oven. Half the bakery was yours.'
      : has('bell-thief') ? 'Bess gave you a key after the second broken window.' : '';
    if (memory) {
      const news = has('rent-returned') ? 'Bess repaid your fifteen silver out of the sugar tin.'
        : has('breakfast-paid') ? 'Your loan bought breakfast for fifteen hungry people.'
        : has('bell-paid') ? 'Bess owes you 15 silver for the rent.'
        : has('bell-table') ? 'You sold the table. Bess rolls dough on the front door now.'
        : has('bell-favor') ? 'A friend helped Bess keep the table.'
        : tale.ending ? 'Bess had the trunk fitted with hinges that open both ways.' : 'Check the trunk at your next camp for her reply.';
      items.push({ icon: 'bakery', name: 'Bell Street key', text: `${memory} ${news}` });
    }
  }
  if (has('crown') && !has('crown-at-kettle')) items.push({ icon: 'crown', name: 'The boy’s crown', text: 'Stolen at the Coronation. Fizzwick served eight months for it, four years before you took it.' });
  if (has('claim-slip')) items.push({ icon: 'claim', name: 'Torn claim slip', text: has('minute-returned')
    ? 'One minute, returned to Carol Whitlock. Arthur made his call.'
    : has('claim-matched') ? 'The torn edge fits Carol Whitlock’s claim. In green ink, “LIFT THE TRAY.”'
    : '8:46 · Lost Property · Drawer W. The other half is missing.' });
  if (has('dance-card')) items.push({ icon: 'dance', name: 'The Yellow Room', text: 'Tuesday dance · Admit two. “Carol leads.” Look for Carol Whitlock on M Street.' });
  if (has('dance-missed')) items.push({ icon: 'dance', name: 'The Yellow Room', text: 'Tuesday dance · Admit two. You never gave Carol the ticket.' });
  if (has('dance-returned')) items.push({ icon: 'dance', name: 'The Yellow Room', text: has('dance-hob') ? 'Hob got the kick on the third try. Carol leads.'
    : has('dance-you') ? 'Heel. Toe. Kick. Carol missed a step so you wouldn’t miss it alone.' : 'Back in Carol Whitlock’s hands.' });
  if (has('ticket')) items.push({ icon: 'fare', name: 'One-way ticket', text: 'Farragut North to Thornwood · 8:47. On the back, in your handwriting, DON’T FALL ASLEEP.' });
  if (has('brass-catch')) items.push({
    icon: 'mail', name: 'The brass catch',
    text: 'A rubbing from Nell’s chessboard. Her father can press from inside the last car. Someone has to press from the platform side.'
      + (!has('night-mail') ? ' Rita has to stay with the night shift.'
        : has('minute-returned') ? ' Show Rita at the doors. You’ll need four helpers and room on the train.'
        : ' Rita can get the doors open, but she needs someone at Lost Property to reach the last car.'),
  });
  if (has('thornwood-chest')) items.push({ icon: 'note', name: 'Note from the left boot', text: '“If the bell rings twice, run.”' });
  if (paySlipWaiting(tale)) items.push({ icon: 'mail', name: 'Nell’s pencil', text: PAY_SLIP_CLUE });
  if (tale.letter && (has('name-door') || has('name-book'))) items.push({ icon: 'mail', name: 'First pay slip',
    text: `Isaac Green, signed out by ${tale.letter.to}. Both names are on ${has('name-door') ? 'the brass plate of the mail coach' : 'the register in Room 7'}.` });
  if (pigeonWaiting(tale)) items.push({ icon: 'mail', name: 'Kit’s racing card', text: PIGEON_CLUE });
  if (has('next-line') || has('blank-page')) items.push({ icon: 'mail', name: 'Sixpence’s receipt',
    text: 'Two orders delivered. Both signals green. ' + (has('next-line') ? 'One letter about breakfast.' : 'One blank sheet, folded very small.') });
  if (tale.letter?.farewell) {
    const { from, to } = tale.letter.farewell;
    items.push({ icon: 'mail', name: UNDER_SEAT, text: `From ${firstName(from)} to ${to}. “${LAST_WORD[from]}”` });
  }
  if (tale.letter?.enclosure) {
    const { id, enclosure } = tale.letter, slip = ENCLOSURES[id];
    if (slip) items.push({ icon: 'note', name: slip.title, text: has('delay-used')
      ? `${enclosure} held the train for two minutes while Denise opened the gate.`
      : has('delay-kept') ? 'You kept the slip and stood guard at the gate.' : slip.hint });
  }
  if (tale.letter) items.push({ icon: 'mail', name: `Letter for ${tale.letter.to}`, text: has('radio-air') || has('radio-line')
    ? 'Answered at Studio B. The reply will be filed in Dead Letters at the end of the journey.'
    : has('radio-invited') ? 'Lou Finch has a caller waiting for you in Studio B.' : '“If undelivered, try the taxi.”' });
  return items;
}

// Express Boots and the personal keepsakes have their own scenes.
export const SHARED_FINDS = [...FINDS.filter(id => id !== 'boots'), ...Object.keys(MASTERWORKS)];
const rare = new Set(['spark', 'token', 'whistle', 'deadman', 'scratcher', 'blindspot']);
export const quality = (id: string) => Object.hasOwn(MASTERWORKS, id) ? 'Masterwork' : rare.has(id) ? 'Rare' : 'Uncommon';
export const returnValue = (f: Find) => (Object.hasOwn(MASTERWORKS, f.id) ? 16 : rare.has(f.id) ? 12 : 8) + (f.stamp ? 4 : 0);
const known = (id: string) => SHARED_FINDS.includes(id);
const validScene = (id?: string) => id === undefined || (typeof id === 'string' && Object.hasOwn(SCENES, id));
export const validSpoils = (s: Spoils) => Array.isArray(s?.drops) && validScene(s.scene) && s.drops.length <= 2 && s.drops.every(known)
  && (s.chest === undefined || (known(s.chest) && !s.drops.includes(s.chest))) && new Set(s.drops).size === s.drops.length
  && validStamps(s.stamps, s.chest ? [...s.drops, s.chest] : s.drops);

export function validLedger(book: Ledger | undefined) {
  return book === undefined || (!!book && SECTIONS.every(k => Array.isArray(book[k]) && book[k].length <= 24 &&
    book[k].every(line => typeof line === 'string' && line.length > 0 && line.length <= 512)));
}

export function validPack(t: Tale) {
  if (!validLedger(t.ledger)) return false;
  const { pack = [], equipped = {} } = t;
  return Array.isArray(pack) && pack.length <= SHARED_FINDS.length && pack.every(f => known(f?.id) && (f.stamp === undefined || isStamp(f.stamp)) && validScene(f.scene) && SOURCES.includes(f.source))
    && new Set(pack.map(f => f.id)).size === pack.length && !!equipped && typeof equipped === 'object' && !Array.isArray(equipped)
    && Object.entries(equipped).every(([id, who]) => known(id) && typeof who === 'string' && (who === t.you.id || Object.hasOwn(t.bonds, who))
      && Object.values(equipped).filter(v => v === who).length <= SLOTS);
}

/** Draw once when a fight ends. The journal keeps the item IDs, including the still-closed chest. */
export function spoils(rng: Rng, tale: Tale, party: Build[], defeated: number, chest: boolean | 'river'): Spoils {
  const owned = new Set([...Object.values(tale.finds).flat(), ...(tale.pack ?? []).map(f => f.id)]);
  const heroes = party.map(b => toCreature(b));
  const available = SHARED_FINDS.filter(id => {
    const from = MASTERWORKS[id]?.from ?? 1;
    const ready = from === 'river' ? chest === 'river' : from <= tale.level;
    return ready && !owned.has(id) && !tale.flags.includes('returned-' + id) && heroes.some(c => BOONS[id]!.fits(c));
  });
  // Give a party coming back to combat after a quiet level something new to try.
  const debut = !chest && !Object.keys(MASTERWORKS).some(id => MASTERWORKS[id]!.from === tale.level &&
    (owned.has(id) || tale.flags.includes('returned-' + id)));
  const firstWork = !(tale.pack ?? []).some(f => MASTERWORKS[f.id]);
  let awarded = false;
  function draw(chance: number) {
    const special = rng.next() < chance;
    const works = available.filter(id => MASTERWORKS[id]);
    const regular = available.filter(id => !MASTERWORKS[id]);
    const reserved = works.filter(id => MASTERWORKS[id]!.from === 'river');
    const fresh = debut && !awarded ? works.filter(id => MASTERWORKS[id]!.from === tale.level) : [];
    const drawWork = works.length && (!regular.length || (!awarded && (firstWork || rng.next() < (chest ? 0.65 : 0.32))));
    if (drawWork || reserved.length || fresh.length) awarded = true;
    const tier = reserved.length ? reserved : fresh.length ? fresh : drawWork ? works : regular.filter(id => rare.has(id) === special);
    const choices = tier.length ? tier : regular;
    const pick = choices[Math.floor(rng.next() * choices.length)];
    if (pick) available.splice(available.indexOf(pick), 1);
    return pick;
  }
  const bonus = chest ? draw(0.65) : undefined;
  const drops: string[] = [];
  for (let n = 0; n < defeated && drops.length < 2 && available.length; n++) {
    if (n && rng.next() >= 0.2) continue;
    const id = draw(0.2);
    if (id) drops.push(id);
  }
  // Roll after drawing the base items so older seeds keep their drops. Chests always have a stamp.
  const stamps: Stamps = {};
  const seen = new Set(tale.pack?.map(f => f.stamp));
  const all = Object.keys(STAMPS).filter(isStamp);
  for (const id of bonus ? [bonus, ...drops] : drops) {
    if (id !== bonus && !MASTERWORKS[id] && rng.next() >= 0.35) continue;
    const fresh = all.filter(key => !seen.has(key));
    const choices = fresh.length ? fresh : all;
    const stamp = choices[Math.floor(rng.next() * choices.length)]!;
    stamps[id] = stamp;
    seen.add(stamp);
  }
  return { drops, ...(bonus && { chest: bonus }), ...(Object.keys(stamps).length && { stamps }) };
}

/** Only owned, compatible items can change a hero. A learned talent can supersede a find. */
export function gear(t: Tale, b: Build) {
  const fixed = t.finds[b.id] ?? [], c = toCreature(b);
  for (const id of fixed) BOONS[id]!.grant(c);
  const worn: string[] = [], stamps: Stamps = {};
  for (const { id, stamp } of t.pack ?? []) {
    if (t.equipped?.[id] !== b.id || fixed.includes(id) || !BOONS[id]!.fits(c) || worn.length >= SLOTS) continue;
    worn.push(id);
    BOONS[id]!.grant(c);
    if (stamp) stamps[id] = stamp;
  }
  const sets = activeSets([...fixed, ...worn]);
  for (const set of sets) set.grant(c);
  for (const stamp of Object.values(stamps)) STAMPS[stamp].grant(c);
  return { c, fixed, worn, sets, stamps };
}

export function lostSet({ fixed, worn, sets }: ReturnType<typeof gear>, id: string) {
  if (!worn.includes(id)) return;
  const remaining = activeSets([...fixed, ...worn.filter(key => key !== id)]);
  return sets.find(set => set.pieces.includes(id) && !remaining.includes(set));
}

/** Add the Warden’s flask after applying all worn supplies, including First aid stamps. */
export function supplies(t: Tale, c: Creature) {
  return t.flags.includes('flasks') ? { ...c.items, 'healing-potion': (c.items['healing-potion'] ?? 0) + 1 } : c.items;
}

export function equip(t: Tale, b: Build, id: string) {
  if (!t.pack?.some(f => f.id === id)) return false;
  const equipped = t.equipped ??= {};
  if (equipped[id] === b.id) { delete equipped[id]; return true; }
  const { c, fixed } = gear(t, b);
  if (fixed.includes(id) || !BOONS[id]!.fits(c) || Object.values(equipped).filter(v => v === b.id).length >= SLOTS) return false;
  equipped[id] = b.id;
  return true;
}

/** Try each slot without touching the save. The pack only commits the selected assignment. */
export function replacements(t: Tale, hero: Build, incoming: string, holder?: Build) {
  const held = (t.pack ?? []).filter(f => t.equipped?.[f.id] === hero.id);
  if (held.length !== SLOTS || t.equipped?.[incoming] === hero.id) return [];
  return held.flatMap(out => {
    const equipped = { ...t.equipped };
    delete equipped[out.id];
    const preview = { ...t, equipped };
    if (!equip(preview, hero, incoming)) return [];
    const exchange = { ...preview, equipped: { ...equipped } };
    const gains = (b: Build) => gear(exchange, b).sets.length > gear(t, b).sets.length;
    const trade = holder && t.equipped?.[incoming] === holder.id && equip(exchange, holder, out.id)
      ? { equipped: exchange.equipped, both: gains(hero) && gains(holder) } : undefined;
    return [{ out, equipped, trade }];
  });
}
