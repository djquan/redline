import { BOONS } from '../rules/boons';
import type { Director } from './director';
import { as } from './people';
import { firstName, type Mate, type World } from './world';

export const TRUNK = { x: 3, y: 10 };
const showTrunk = (d: Director) => d.look({ x: TRUNK.x + 0.25, y: TRUNK.y + 0.25 }, 0.36);
const RENT = 15;
const BESS = { name: 'Bess Sedge, in pencil' };
const memories: Record<string, string> = {
  acolyte: 'A streak of candle wax on the handle. You used to bring her the temple ends.',
  acrobat: 'There’s a heel mark on the ceiling in that kitchen. You know whose.',
  criminal: 'A bit of wire in the lock. The first trick you ever taught her.',
  entertainer: 'You can still get a laugh out of her by doing the voice of the man who sells flour.',
  farmhand: 'She used to save the broken loaves for the pigs. You ate well on the walk home.',
  'field-medic': 'You taught her to wrap a burn. She taught you to stop grabbing pans.',
  gladiator: 'She once put your face on a pie. The man you fought bought six.',
  guard: 'Your whole watch used to queue at that window. The captain came round the back.',
  hunter: 'There was a hook beside her door for your rabbits. She always paid you in pies.',
  noble: 'She’s the only person who ever sent an invoice to your family for crumbs.',
  scholar: 'You did her books one winter. There were three columns. Paid, owing, and hungry.',
  'street-urchin': 'She always let the same window stick. A child could get a hand in.',
  warrior: 'You carried one of her biscuits through a campaign. It chipped the knife you cut it with.',
};

const favors: Record<Mate, string> = {
  maren: 'I’ll put the watch down for thirty breakfasts. They already eat there. It’s time they paid.',
  brannoch: 'Give me a minute with that lock. There’s a little gold in every decent piece of brass. And quite a lot in this one.',
  pip: 'There’s a reward out for this very trunk. Shall we collect it? Don’t worry, it’s me who’s offering.',
  grukka: 'I’ve got three good pelts. Send them. The one with the bald patch goes on the inside.',
  fizzwick: 'I owe her for a wedding cake. The wedding fell through. The cake went ahead.',
  ilyrene: 'The academy pays for my meals. There’s a form for arrears. I can make that form do extraordinary things.',
};

function origin(w: World) {
  return w.has('bell-lodger') ? 'lodger' : w.has('bell-partner') ? 'partner' : w.has('bell-thief') ? 'thief' : null;
}

const rentSettled = (w: World) => w.has('bell-paid') || w.has('bell-table') || w.has('bell-favor');

export function trunkLabel(w: World, night: number) {
  if (w.has('bell-front') || w.has('bell-back-stair')) return null;
  if (rentSettled(w)) return 'Two keys';
  if (origin(w)) return 'Bess’s reply';
  return night === 0 ? 'Your trunk' : null;
}

async function remember(d: Director, w: World) {
  await d.say(null, `A trunk with your name on it, right down to the way you write the last letter. Inside, a floury handprint and a brass key. Bess Sedge’s bakery, Bell Street. ${memories[w.you.background] ?? ''}`);
  const choice = await d.choose(null, 'Bess gave you a key once. Why?', [
    { id: 'lodger', text: 'I slept upstairs. She never charged me.' },
    { id: 'partner', text: 'Half the shop was mine. I bought the oven.' },
    { id: 'thief', text: 'I broke in twice. She was sick of replacing the glass.' },
    { id: 'shut', text: 'Put the key back. Close the trunk.' },
  ]);
  if (choice.id === 'shut') return;
  w.flag('bell-' + choice.id);
  const memory = choice.id === 'lodger' ? 'She had one rule. If another person came knocking you took the small bed.'
    : choice.id === 'partner' ? 'You drew a line down the middle of the shop in chalk. It got as far as the big table. Neither of you could bear to split the table.'
    : 'The third night you used the door. She was waiting with two bowls of stew and a pane of glass for you to fit.';
  await d.showObject('bess-note', true);
  await d.say(null, memory, 'Under the lining, a pencil. You write “Bess?” on the underside of the lid. By the time you shut it, somebody has put a thumbprint in the question mark.');
  w.did('You wrote to Bess on Bell Street. Check the trunk next time you camp.');
}

async function rent(d: Director, w: World) {
  const old = origin(w);
  const friend = w.mates.filter(m => w.trusts(m)).sort((a, b) => w.bond(b).regard - w.bond(a).regard)[0];
  await d.say(BESS, `${w.name}, if that’s you in there, bang twice.`);
  await d.say(null, 'You do. From the other side of the lid comes one very long, very fierce hug. The hinges creak.');
  await d.say(BESS, old === 'partner' ? 'Our rent went up. I made a decision for both of us. You can veto it if you’re quick.' : old === 'thief' ? 'I’ve come round to your way of thinking about property. Specifically my landlord’s.' : 'I’ve got six upstairs now. You’d be on the small bed. You’d be sharing it.');
  const pick = await d.choose(BESS, 'I’m fifteen silver short on the rent. The joiner’s coming for the big table at four. Tell me where we’re going to roll the dough.', [
    ...(w.tale.silver >= RENT ? [{ id: 'paid', text: `Push ${RENT} of your ${w.tale.silver} silver through the lining. Keep the table.` }] : []),
    ...(friend ? [{ id: 'favor', text: `Ask ${firstName(friend)} for a hand.`, why: `${firstName(friend)} trusts you` }] : []),
    { id: 'table', text: 'Sell it. Use the front door. Lift it off the hinges and lay it flat.', why: w.tale.silver < RENT ? `You have ${w.tale.silver} of ${RENT} silver` : 'Keep your silver' },
  ]);
  w.flag('bell-' + pick.id);
  if (pick.id === 'paid') {
    w.earn(-RENT);
    await d.say(BESS, 'I’m writing down that this is a loan. I want you to come and collect it.');
  } else if (pick.id === 'favor' && friend) {
    await d.say(as(friend), favors[friend]);
    await showTrunk(d);
    await d.say(BESS, `Tell ${firstName(friend)} there’s a pie here with their name on it. I mean that literally. I’ve done the lettering.`);
  } else await d.say(BESS, 'I’ve got two trestles. And if the landlord comes looking for a way in, I’ll tell him he’s standing on it.');
  w.did(pick.id === 'table' ? 'You sold the big table on Bell Street. Bess is using the door.' : 'You kept the big table on Bell Street. Bess has one more thing to ask.');
}

async function keys(d: Director, w: World) {
  const bare = w.has('bell-table');
  await d.showObject('spare-key', true);
  await d.say(null, 'The brass key has split lengthwise down the middle. Both halves have teeth.');
  const c = await d.choose(BESS, bare ? 'We’ve got a new front door. Red. I’ve got two keys here. Which one shall I make copies of?' : 'I’ve been thinking about the empty rooms next door. I can cut a dozen keys out of that bit of brass. Who gets them?', [
    { id: 'front', text: 'Anyone who needs a bed. Leave the porch light on.', why: BOONS['front-key']!.text },
    { id: 'back-stair', text: 'Anyone who needs to get away unseen. Keep the back stair clear.', why: BOONS['back-stair-key']!.text },
  ]);
  w.flag('bell-' + c.id);
  const key = c.id + '-key';
  w.find(w.you.id, key, BOONS[key]!.name);
  w.did(c.id === 'front' ? 'A bed for anyone on Bell Street. You kept a front door key.' : 'A quiet way out of Bell Street. You kept a back stair key.');
  await d.say(BESS, origin(w) === 'lodger' ? 'The small bed’s still yours.' : origin(w) === 'partner' ? 'I’ve painted both our names over the door. Your half’s a little bigger. Don’t get used to it.' : 'Funny. We started out trying to keep you out.');
  await d.say(null, 'Two knocks. You knock twice back.');
}

/** A missed second night can be caught up at the last camp. */
export async function trunk(d: Director, w: World, night: number) {
  await showTrunk(d);
  if (origin(w)) await d.showObject('bess-note', true);
  await d.lid(TRUNK, true);
  if (!origin(w)) await remember(d, w);
  else {
    if (!rentSettled(w)) await rent(d, w);
    if (night === 2) await keys(d, w);
  }
  await d.lid(TRUNK, false);
  await d.look(TRUNK);
}

export async function bellStreet(d: Director, w: World) {
  const past = origin(w);
  if (!past) return;
  const sign = w.has('bell-front') ? 'BEDS UPSTAIRS. The word FULL is painted on the other side. Nobody has ever turned it over.'
    : w.has('bell-back-stair') ? 'DELIVERIES AT REAR. There’s a little map on the back of every loaf wrapper showing which alley comes out by the river.'
    : 'BACK IN FIVE. Bess is at the joiner’s, asking if a trunk can be made to open from both sides.';
  const end = w.tale.ending;
  let home: string;
  if (end === 'forward') {
    if (past === 'partner') {
      home = w.has('bell-front') || w.has('bell-back-stair')
        ? 'The sign painter offers to take the other name off the shop. Bess won’t let him. “Whoever it is, I gave them the bigger half.”'
        : 'There’s a chalk line across the floor of the bakery. Bess has forgotten who drew it. Every time she scrubs the flags she goes round it.';
    } else if (past === 'thief') {
      home = 'Bess catches a stranger outside trying a key in the lock. By the time you get up the nerve to turn it, she’s laid a place for you.';
    } else {
      home = 'Bess doesn’t know you. She asks if you need a bed. You say you’ll take the small one. She wants to know how you knew about it.';
    }
  } else if (!rentSettled(w)) {
    home = 'Under the lid, a pencil reply to your question. “Yes, it’s me. Are you eating?”';
  } else if (end === 'relieved') {
    home = 'Every evening Bess puts a parcel in the trunk, addressed to THE DRIVER. She slices the apple so you can eat it with one hand.';
  } else if (w.has('bell-table')) {
    home = 'On Sunday mornings there’s a small, round hole in every seventh bun, just the size of a keyhole.';
  } else if (w.has('bell-paid')) {
    home = 'There are fifteen silver pieces at the end of the big table. Whenever Bess needs to borrow one she asks the trunk first.';
  } else {
    home = 'At closing time Bess knocks twice on the trunk. It’s how the new hands know they can go home.';
  }
  await d.say(null, `The sign on Bell Street says ${sign}`, home);
}
