import type { Chapter, Choice, CommonBeat, Director, Speaker } from './director';
import { loads, type Load } from './hill-map';
import { MILLER, HOME_SELA } from './low-fell';
import { KAVI, LUZ } from './market';
import { here } from './number-six';
import { TRAVELLER, WORKER, as, only } from './people';
import { FOURTH_ACT, GIRL } from './school';
import type { World } from './world';

const LINN: Required<Speaker> = {
  name: 'Linn Rusk', look: { ...TRAVELLER, hair: '#e8e2d5', cloth: '#843747', accent: '#e9bc80', features: ['glasses', 'post-coat'] },
};
const DIVER: Required<Speaker> = {
  name: 'Otta of the Nine Locks', look: { ...WORKER, hair: '#333529', cloth: '#15787a', accent: '#f0a51b', features: ['oilskin'] },
};

function green(w: World) {
  const chief = w.has('crew-operators') ? LUZ : w.has('crew-divers') ? DIVER : KAVI;
  return [here(MILLER, 'pella', 15, 3, 13, 4), here(GIRL, 'driver', 13, 4, 15, 3),
    here(LINN, 'linn', 11, 9, 12, 10), here(chief, 'chief', 9, 5, 11, 6),
    ...(w.has('sela-home') ? [here(HOME_SELA, 'sela', 12, 4, 13, 4)] : [])];
}

const villagers = [
  here({ name: 'A shepherd', look: { ...WORKER, hair: '#945133', cloth: '#686730', features: ['beard'] } }, 'shepherd', 4, 5, 3, 5),
  here({ name: 'A farmer', look: { ...TRAVELLER, hair: '#b9ad97', cloth: '#934729', features: ['braids'] } }, 'farmer', 17, 5, 17, 4),
  here({ name: 'A boy in a coat', look: { ...TRAVELLER, cloth: '#d47521', scale: 0.68, features: ['post-coat'] } }, 'boy', 14, 4, 15, 3),
  here({ name: 'A porter', look: { ...WORKER, cloth: '#465684', features: ['pockets'] } }, 'porter', 8, 5, 9, 6),
  here({ name: 'A passenger', look: { ...TRAVELLER, cloth: '#8e5530', features: ['glasses'] } }, 'waiting', 7, 7, 9, 6),
];

const onGreen = (who: Required<Speaker>, common: CommonBeat) => ({ ...who, acting: { common } });

async function firstCry(d: Director, w: World) {
  await d.look({ x: 10.6, y: 2.8 }, 1.34);
  await d.say(null, 'The village common. The station has sunk up to its clock. Pella’s counted forty-six. Everyone’s listening for a sound behind the green door.');
  await d.look({ x: 14.8, y: 2.7 }, 0.78, { acting: { common: 'cry' } });
  await d.say(null, 'A thin, furious cry. A boy on the doorstep jumps clear out of his boots.');
  await d.say(onGreen(MILLER, 'boots'), 'Go on in and meet your sister. In your socks is fine. I’ll get the boots.');
  await d.crowd([...green(w), ...villagers.filter(p => p.id !== 'extra-boy')]);
  await d.say(onGreen(GIRL, 'register'), 'I’ve got a line left in the book. What do I write down for the time?');
  await d.say(onGreen(MILLER, 'reply'), 'Oh, pick a nice one. Her mother’s been at it since Tuesday.');
  await d.look({ x: 9.1, y: -0.5 }, 0.72);
  const time = await d.choose(null, '10:10. Birdie’s lived these five minutes for forty years. What should she write?', [
    { id: 'birth-here', text: '“Ten past ten. She was born here.”' },
    { id: 'birth-first', text: '“One minute old. We’ll count from there.”' },
    { id: 'birth-ask', text: '“Bring the book to her mother.”' },
  ]);
  w.flag(time.id);
  await d.look({ x: 14, y: 3.2 }, 0.79, time.id === 'birth-ask' ? { acting: 'birth-book' } : undefined);
  if (time.id === 'birth-ask') {
    await d.say(null, 'The book comes back with a correction in a shaky hand. Ten past ten, just after her brother lost his boots.');
  } else if (time.id === 'birth-first') await d.say(onGreen(GIRL, 'register'), 'Look at all that space to the right. She might get a hundred years in there.');
  else await d.say(onGreen(GIRL, 'register'), 'I’ll draw a little picture of the house. She might want to come and see it.');
  await d.say(onGreen(MILLER, 'count'), 'Forty-seven. That’s the whole hill. I’ll ride with the family.');
  if (w.has('sela-home')) await d.say(onGreen(HOME_SELA, 'sela'), 'I’ll take them down the way I used to go to school. Have to duck under the holly.');
  else if (w.has('selas-coat')) {
    await d.say(onGreen(MILLER, 'coat'), 'I hate leaving that coat here. I always told Sela, if you lose me, wait under the clock.');
    const coat = await d.choose(null, 'What should Pella do with Sela’s coat?', [
      { id: 'coat-mark', text: '“Hang it on the clock. Pin our route inside.”', why: 'A sign for Sela' },
      { id: 'coat-aboard', text: '“Bring it. She’ll need something dry when we find her.”', why: 'Look for Sela on the line' },
    ]);
    w.flag(coat.id);
    if (coat.id === 'coat-mark') {
      await d.look({ x: 10, y: 2 }, 0.7);
      await d.showObject('fell-coat', true);
    }
    await d.say(onGreen(MILLER, coat.id === 'coat-mark' ? 'mark' : 'coat'), coat.id === 'coat-mark' ? 'Pin it to the left pocket. That’s where she keeps her gloves.' : 'Here, you carry it. I promised I’d help with the little one.');
  }
}

const freight = {
  flock: { label: 'Three ewes', at: { x: 2, y: 5 }, saved: 'the ewes', check: { skill: 'nature', dc: 23 },
    try: 'Teach them to follow a trail of oats.', safe: 'All three make it down at a trot. The last one tries to get into the cab.',
    deck: 'The first ewe walks the plank at a trot. The other two follow. Saucer waits for all twelve feet to settle before she moves.',
    missed: 'They’ll be all right on the high pasture. The shepherd opens the far gate and watches until they’re over the ridge.' },
  seed: { label: 'Seed potatoes', at: { x: 18, y: 4 }, saved: 'next year’s crop', check: { skill: 'survival', dc: 23 },
    try: 'Cut the eyes out. Carry them in your pockets.', safe: 'All six varieties, enough to plant a field. The farmer keeps a hand over the shoots on the bumps.',
    deck: 'The farmer sets the trays where the shoots can get the sun. “Leave those alone,” she tells Saucer. “I know what you’re like.”',
    missed: 'The farmer buries two boxes high in the bank. If she’s back by spring they might still be good.' },
  plates: { label: 'Glass negatives', at: { x: 13, y: 10 }, saved: 'the photographs', check: { skill: 'crafting', dc: 23 },
    try: 'Pad the case with strips of sheepskin.', safe: 'The plates make it down without a chip. Linn wraps her own wedding in a stocking.',
    deck: 'Linn puts the plates on the deck. From below, you can see the whole village going by against the sky.',
    missed: 'Linn locks the plates in the loft and leaves the key in the door. She takes her wedding picture with her.' },
} as const;

async function muster(d: Director, w: World): Promise<Load> {
  await d.look({ x: 9.4, y: 5.4 }, 0.89);
  let cargo: Load;
  if (w.has('crew-operators')) {
    await d.say(onGreen(LUZ, 'crew'), 'Nine houses cut off. We’ve had a voice back from all nine. There’s a path between the gardens if you take down the wash.');
    await d.say(onGreen(LUZ, 'crew'), 'I told Linn, the picture lady, we’d take her glass negatives in our switchboard cases. That’s how I got my wife’s portrait home.');
    cargo = 'plates';
  } else if (w.has('crew-divers')) {
    await d.say(onGreen(DIVER, 'crew'), 'Otta. Fin sent us. There’s a tunnel under the mill. You can get a flat boat right up to the back of the green.');
    await d.say(onGreen(DIVER, 'crew'), 'We’ll take the family down in it. Room for the seed boxes under the seats. Nothing heavier.');
    cargo = 'seed';
  } else {
    await d.say(onGreen(KAVI, 'crew'), 'Ninety sections of bridge and we needed eighty-nine. I laid the last one flat so you can get a chair up the step.');
    await d.say(onGreen(KAVI, 'crew'), 'The shepherd and I will walk his ewes down when the bridge clears. He’s promised me a sweater.');
    cargo = 'flock';
  }
  await d.crowd(green(w));
  await d.look({ x: 8, y: 6 }, 0.84, { acting: { common: 'cart' } });
  await d.say(null, 'Forty-seven names. Pella counts them twice. Everyone has a seat. Three loads are still on the green. The crew can carry one, the handcart another.');
  w.flag('hill-safe');
  return cargo;
}

async function inspect(d: Director, w: World, load: Load) {
  const f = freight[load];
  if (load === 'flock') {
    await d.look(f.at, 0.66, { acting: { hill: 'ewes' } });
    await d.say(null, 'Three ewes with brass in their ears. Mother, daughter, granddaughter. The oldest pulls at your sleeve with her lips.');
    if (w.along('grukka')) await d.say({ ...as('grukka'), acting: { hill: 'mind-cart' } }, 'That one knows what a cart is. Look. She’s making up her mind whether to get on it.');
  } else if (load === 'seed') {
    await d.look(f.at, 0.66, { acting: { hill: 'bins' } });
    await d.say(null, 'Six kinds of potato, each in its own row. A green shoot on every one. The first row is marked EARLY SUNDAY.');
    if (w.tale.pack?.some(f => f.id === 'glasshouse') && w.once('sunday-eye')) {
      await d.look(f.at, 0.66, { acting: { earlySunday: 'case' } });
      await d.say(null, 'The farmer cuts out one eye with her thumbnail and beds it in your Pocket Greenhouse. “Take that one with you. It’ll grow on a windowsill.”');
    }
    if (w.has('green-library')) {
      await d.look(f.at, 0.66, { acting: { hill: 'bins' } });
      await d.say(null, 'You know some of these names from the Walking Orchard. One of them is yours.');
    }
  } else {
    await d.say({ ...LINN, acting: { hill: 'weddings' } }, 'Forty years of weddings. A few funerals. Nine crooked pictures of the same dog. I’ve never been able to get him to sit.');
    await d.say({ ...LINN, acting: { hill: 'last-train' } }, 'Here’s the last train that stopped at Low Fell. See that man in front with his hand up? I thought he was waving to me.');
    if (w.tale.pack?.some(f => f.id === 'boxcamera') && w.once('flagman-print')) {
      await d.look(f.at, 0.66, { acting: { flagman: 'flagman-print' } });
      await d.say(null, 'Linn holds the glass up against a white cloud. You make a copy with the Box Camera. In the print you can see the two empty fingers of his glove.');
    }
    if (w.has('last-driver')) {
      await d.look(f.at, 0.66, { acting: { hill: 'last-train' } });
      await d.say(null, 'Mila saw an old man on the track that first Thursday. She rang and rang. The train went right through him.');
    }
    w.flag('saw-flagman');
  }
  w.flag('checked-' + load);
}

async function loadCart(d: Director, w: World, crew: Load) {
  const free = loads.filter(k => k !== crew);
  for (;;) {
    await d.look({ x: 10, y: 6.2 }, 1.45);
    const id = await d.roam([
      ...loads.map(k => ({ id: k, label: freight[k].label + (k === crew ? ' · Crew' : ''), at: freight[k].at, done: w.has('checked-' + k) })),
      { id: 'cart', label: 'Choose one load', at: { x: 8, y: 6 }, purpose: 'lead' },
    ]);
    const item = loads.find(k => k === id);
    if (!item) break;
    await inspect(d, w, item);
  }
  const last = w.has('ferry-hill') ? 'Saucer can take the last load.'
    : w.has('thimble') || w.has('clean-winch') ? 'The crabs know a shallow crossing for the last load.'
    : w.has('kavi-rope') && !w.has('rope-used') ? 'You still have Kavi’s rope for the last load.'
    : 'You can try to carry the last load yourselves.';
  const take = await d.choose(null, 'The crew will take ' + freight[crew].saved + '. ' + last + ' Which load gets the cart?', free.map(k => ({
    id: 'cart-' + k, text: freight[k].label, why: 'Guaranteed safe',
  })));
  const cart = free.find(k => take.id === 'cart-' + k)!;
  const extra = free.find(k => k !== cart)!;
  w.flag(take.id);
  await d.showObject('fell-cart', false);
  for (const k of [crew, cart]) {
    await d.showObject(`fell-${k}`, false);
    w.flag('rescued-' + k);
  }
  await d.look(freight[extra].at, 0.86);
  const f = freight[extra];
  const roll: Choice = { id: 'try-' + extra, text: f.try, check: f.check, why: 'On a miss, leave them on high ground' };
  const result = await d.choose(null, f.label + '. One last trip down the hill.', [
    ...only(w.has('ferry-hill'), { id: 'deck-load', text: 'Take the last load out to Saucer.', why: 'Saucer can take the whole load' }),
    ...only(w.has('kavi-rope') && !w.has('rope-used'), { id: 'sledge', text: 'Use Kavi’s rope to tow a gate as a sledge.', why: 'Guaranteed safe' }),
    ...only(w.has('thimble') || w.has('clean-winch'), { id: 'chimney', text: 'Follow the hearth crabs down the shallow side.', why: 'Cross on foot with the whole load' }),
    roll, { id: 'leave-high', text: 'Leave this load on high ground. Mark it on the map.', why: 'Come back for them later' },
  ]);
  if (result.id === 'leave-high' || result.passed === false) {
    w.flag('high-' + extra);
    await d.look(f.at, 0.86, { acting: { hillMap: extra } });
    await d.say(null, f.missed);
  } else {
    if (result.id === 'deck-load') {
      w.flag('deck-load');
      await d.showObject('fell-landing', true);
      await d.look({ x: 0.5, y: 13 }, 0.99);
      await d.cue('bell');
      await d.say(null, 'A brass gull and a little star come round the bend. For the first time in its long history, Low Fell Station calls at the top of the hill.');
    } else if (result.id === 'sledge') {
      w.flag('rope-used');
      await d.look({ x: 7, y: 10 }, 0.81, { acting: { hill: { freight: extra, sledge: true } } });
      await d.say(null, 'Two turns round the gatepost. You lower the loaded gate a foot at a time, hand over hand.');
    } else if (result.id === 'chimney') {
      await d.look({ x: 2.5, y: 11.8 }, 0.8, { acting: { common: w.has('thimble') ? 'thimble' : 'shallow' } });
      await d.say(null, w.has('thimble') ? 'A little silver thimble picks out the path. You have to take very small steps.' : 'The Washhouse wades ashore. Where she sets her feet, the water barely reaches your ankles.');
    }
    await d.showObject(`fell-${extra}`, false);
    if (result.id === 'deck-load') {
      await d.showObject(`fell-aboard-${extra}`, true);
      await d.look({ x: -2.7, y: 12.2 }, 0.75);
    } else {
      await d.look({ x: 7, y: 10 }, 0.81, { acting: { hill: { freight: extra, sledge: false } } });
    }
    w.flag('rescued-' + extra);
    await d.say(null, result.id === 'deck-load' ? f.deck : f.safe);
  }
  w.flag('hill-loaded');
}

export const COMMON: Chapter = {
  id: 'common', title: 'Forty-Seven on the Hill', place: FOURTH_ACT,
  lead: w => w.has('hill-loaded') ? 'Go back down to the school train.' : w.has('hill-safe') ? 'Choose a load for the handcart. Your crew will take another.' : 'Count the passengers on the green.',
  async play(d, w) {
    await d.scene('green', 'dusk');
    await d.crowd([...green(w), ...villagers]);
    await firstCry(d, w);
    const crew = await muster(d, w);
    await loadCart(d, w, crew);
    await d.look({ x: 12, y: 9.4 }, 0.69);
    await d.say({ ...LINN, acting: { hill: 'portrait' } }, 'Saved one clean plate. Will you stand still a moment? All of you. It’s for the baby. People ought to know who came for them.');
    await d.look({ x: 12, y: 9.4 }, 0.69, { acting: { hill: 'sleeve' } });
    await d.say(null, 'A click. Linn slides the plate into a black sleeve. She’s the last one down the hill.');
    w.did('Forty-seven passengers from the hill. ' + (loads.every(k => w.has('rescued-' + k))
      ? 'The photographs, the sheep and next spring’s crop came with them.' : 'They left a mark on the map for the next trip.'));
    w.flag('hill-photo');
  },
};
