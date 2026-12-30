import type { Chapter, Director } from './director';
import { KAVI, LUZ } from './market';
import { ALBA, here } from './number-six';
import { TRAVELLER, WORKER, as, only } from './people';
import { tomatoSeeds } from './porchlight';
import { BUNDLED_MAY } from './rescue';
import { FOURTH_ACT, GIRL } from './school';
import { FIN } from './water-and-wood';
import type { World } from './world';

const quay = { ...FIN, name: FIN.name + ' · on the phone' };
const market = [
  here(BUNDLED_MAY, 'flowers', 12, 6, 10, 6), here(GIRL, 'driver', 10, 6, 12, 6),
  here(KAVI, 'kavi', 8, 3, 10, 6), here(LUZ, 'luz', 3, 5, 5, 7), here(ALBA, 'alba', 17, 4, 15, 6),
] as const;
const queue = [
  here({ name: 'A traveler', look: { ...TRAVELLER, cloth: '#cd7043', features: ['glasses'] } }, 'queue-0', 13, 6, 12, 6),
  here({ name: 'A cobbler', look: { ...WORKER, cloth: '#4c6b79', features: ['kettle-apron', 'beard'] } }, 'queue-1', 14, 6, 12, 6),
  here({ name: 'A nurse', look: { ...TRAVELLER, cloth: '#6584bc', features: ['braids'] } }, 'queue-2', 14, 7, 14, 6),
  here({ name: 'A cook', look: { ...WORKER, cloth: '#694389', features: ['cap'] } }, 'queue-3', 15, 7, 13, 7),
  here({ name: 'A crossing guard', look: { ...TRAVELLER, cloth: '#a55938', features: ['radio-vest'] } }, 'queue-4', 16, 7, 13, 7),
  here({ name: 'A porter', look: { ...WORKER, cloth: '#53786a', features: ['beard', 'pockets'] } }, 'queue-5', 17, 7, 15, 7),
];

async function firstTwenty(d: Director, w: World) {
  await d.look({ x: 11, y: 6 }, 0.92);
  await d.say(null, 'Back at Union Market. The line at the mail cart stretches out into the street. The woman at the front is wearing two coats.');
  await d.say(BUNDLED_MAY, 'May Flowers. I was a passenger on Car Three. I’d like a turn in the front.');
  if (w.has('city-brake')) {
    await d.say(BUNDLED_MAY, w.has('cold-air') ? 'I’ll have those keys back, please. You’d be surprised what else they open.'
      : w.has('tapping-back') ? 'I was the one tapping back with my wedding ring. Here, feel the little flat side.'
      : 'I walked all the way out under Plover. If you think I’m going to walk back you’re badly mistaken.');
  } else if (w.has('city-roof')) await d.say(BUNDLED_MAY, w.has('light-rail') ? 'You can see all the way to Virginia from up on that beam. I’d have enjoyed it more with a handrail.' : 'My car went over the roofs. I saw the nest on top of the water tower. Three little blue eggs.');
  else if (w.has('city-flats')) await d.say(BUNDLED_MAY, 'I came up right through somebody’s kitchen. A green tile fell in my lap. Who do I give it back to?');
  else if (w.has('city-divide') && !w.has('flowers-sent')) await d.say(BUNDLED_MAY, w.has('sack-labels') ? 'Luz found my bag tag. Even had the number of a house I haven’t lived in since I was sixteen.' : 'There’s four cars of luggage downstairs. When I can drive I’m going back for mine.');
  if (w.has('flowers-sent')) {
    await d.say(BUNDLED_MAY, 'There’s a man at the end of the line with my case. Been following me all morning.');
    await d.look({ x: 17.44, y: 7.09 }, 0.63);
    await d.say(null, 'The porter straightens the handle. “They said keep it upright.”');
  } else if (w.has('city-brake')) await d.say(BUNDLED_MAY, 'Once I’ve got my license, I’m going back down for my red case.');
  await d.say(GIRL, 'I told them about the rule. They can go home when they’ve taught somebody else. It might take a long time.');
  await d.say(BUNDLED_MAY, 'That part she told us twice. What I want to know is, do we get to pick who we teach?');
  const terms = await d.choose(BUNDLED_MAY, 'We don’t want to do to somebody else what they did to her.', [
    { id: 'pairs', text: '“Pick somebody you trust. Ask them in person.”', why: 'Train a friend on the return trip' },
    { id: 'open-book', text: '“Leave the book here. Anybody can put their name down.”', why: 'Recruit at the market' },
    ...only(w.has('pledge-kept') || w.has('soup-witness'), { id: 'public-roll', text: '“Let’s read every name and every condition aloud.”', why: w.has('guest-roll') ? 'Read each promise back, as Joe asked' : 'Hold a public vote before each trip' }),
  ]);
  w.flag('terms-' + terms.id);
  if (terms.id === 'pairs') await d.say(BUNDLED_MAY, 'I’ll ask my sister. We don’t speak, but I’m the only one she’ll get in a car with.');
  else if (terms.id === 'open-book') await d.say(BUNDLED_MAY, 'Put a pencil on a string. Leave room for people who want to take their names off.');
  else await d.say(BUNDLED_MAY, 'Good. I’ll read the small print. I was an auctioneer. I can do a whole farm in an afternoon.');
  await d.say(null, 'May signs for Car Two. Nineteen more names underneath hers. With Birdie’s pupil that makes twenty-one.');
  await d.say(GIRL, 'I need nine more. And something for the ones who get carsick. It’s worse if you can see out both ends.');
  w.flag('first-twenty');
}

async function fruit(d: Director, w: World) {
  await d.look({ x: 10, y: 1.9 }, 0.67);
  await d.say(null, 'In the bottom of a box of pears, a little nest of tissue paper. In the nest, one pear ripe enough to eat over a sink.');
  const pick = await d.choose(null, 'There’s a saucer for the money.', [
    ...only(w.tale.silver >= 2, { id: 'buy-pear', text: 'Leave two silver. Give Birdie the ripe one.' }),
    ...only(w.has('green-library') || w.has('ada-pear'), { id: 'grow-pear', text: 'Turn the stem like a key. Ask for thirty.', why: 'The Walking Orchard' }),
    { id: 'sort-pears', text: 'Sort the bruised ones for the cook in exchange for the ripe one.' },
  ]);
  if (pick.id === 'buy-pear') w.earn(-2);
  else if (pick.id === 'grow-pear') {
    await d.say(null, 'The stall shudders. Thirty little parcels thump down, one at a time, each with a dry leaf folded around it.');
    w.flag('thirty-pears');
  } else await d.say(null, 'You fish the soft ones out by feel. The cook puts them straight in the pan, skins and all.');
  await d.look({ x: 10, y: 6 }, 0.63);
  await d.say(GIRL, 'Oh. Can I have a minute?');
  await d.say(null, 'She eats it right down to the pips. Juice runs off the point of her elbow.');
  await d.say(GIRL, 'Do they all do that?');
  if (w.along('grukka')) await d.say(as('grukka'), 'Only the good ones.');
  w.flag('ripe-pear');
}

async function call(d: Director, w: World) {
  await d.look({ x: 3, y: 5 }, 0.74);
  await d.say(LUZ, w.has('live-witness') ? 'Everybody who heard Car Three at the hearing has been ringing back. Nine of us can bring switchboards. Give us a name and we’ll find the house.' : 'I can spare nine operators. We can get a call into any house in the valley. Even if the phone’s under water.');
  await d.say(null, 'In the receiver a woman is giving brisk instructions about a leaking pipe.');
  await d.say(quay, 'Hold it a minute, dear. I’ve got my thumb in the Atlantic.');
  if (w.has('blue-ration')) {
    await d.say(quay, 'We’re still on the air rota. I can’t spare the divers until both wards can breathe.');
    if (w.has('water-fixed') || w.has('suds-pipe')) {
      await d.say(LUZ, 'What about the return pipe on Eighth? If we turn off the dryers, you could borrow the air for the morning.');
      await d.say(quay, 'Yes. That would do it. I can send a team of nine.');
      w.flag('borrowed-air');
    }
  } else await d.say(quay, 'The choir can manage without us. I have nine divers here, dry behind the ears and very keen to put that right.');
  if (!w.has('blue-ration') || w.has('borrowed-air')) w.flag('divers-ready');
  w.flag('phoned-locks');
}

async function tools(d: Director, w: World) {
  await d.look({ x: 8, y: 3 }, 0.73);
  await d.say(KAVI, w.has('guarded-kavi') ? 'I’ve got the brake fixed. Still pulling arrowheads out of my jacket.' : w.has('toll-jobs') ? 'You remember the people we hired off the other roof? They’re here for their first day.' : 'My crew can drive. I’ll have to tell them about the lessons. One of them thinks he knows everything.');
  await d.say(KAVI, 'There’s nine of us. We can bring a bridge in pieces, if you can spare the room. Or take this one coil of rope, whoever you pick.');
  await d.say(null, 'A coil, a pair of gloves, and a knot already tied in one end.');
  if (w.along('maren')) await d.say(as('maren'), 'Two turns around something heavy. Let the post take the pull. You keep the skin on your hands.');
  w.flag('kavi-rope');
}

export const VOLUNTEERS: Chapter = {
  id: 'volunteers', title: 'Nine More Names', place: FOURTH_ACT,
  lead: w => !w.has('first-twenty') ? 'Meet the volunteers at Union Market.' : w.has('phoned-locks') ? 'Choose nine volunteers at Alba’s table.'
    : 'Choose nine volunteers at Alba’s table. Call the Nine Locks to ask for divers.',
  async play(d, w) {
    await d.scene('market', 'day');
    if (w.has('flowers-sent')) await d.showObject('porter-case', true);
    await d.crowd([...market, ...queue]);
    await firstTwenty(d, w);
    for (;;) {
      await d.look({ x: 10, y: 5 }, 1.46);
      const stop = await d.roam([
        ...(w.has('porchlight') ? [{ id: 'tomato', label: 'May · Tomato seeds', at: market[0].at, actor: market[0].id,
          height: 3.2, done: w.has('one-each') || w.has('market-box') }] : []),
        { id: 'stall', label: 'Fresh pears', at: { x: 10, y: 1 }, height: 2.8, done: w.has('ripe-pear') },
        { id: 'river-phone', label: 'Luz · Call the Nine Locks', actor: market[3].id, at: market[3].at, height: 3.2, done: w.has('phoned-locks') },
        { id: 'coil', label: 'Kavi · Rescue gear', actor: market[2].id, at: market[2].at, height: 3.1, done: w.has('kavi-rope') },
        { id: 'last-nine', label: 'Alba · Choose a crew', actor: market[4].id, at: market[4].at, height: 3.3, purpose: 'lead' },
      ]);
      if (stop === 'tomato') await tomatoSeeds(d, w);
      else if (stop === 'stall') await fruit(d, w);
      else if (stop === 'river-phone') await call(d, w);
      else if (stop === 'coil') await tools(d, w);
      else break;
    }
    await d.look({ x: 17, y: 4 }, 0.77);
    await d.say(ALBA, 'We’ve got more hands than we’ve got wheels. I’ll put the others on the relief list. They can start learning when you get back.');
    const crew = await d.choose(ALBA, 'Who’s riding out to Low Fell?', [
      { id: 'riggers', text: 'Kavi and the bridge crew.', why: 'Build a crossing above the water' },
      { id: 'operators', text: 'Luz and the switchboard operators.', why: 'Call the houses cut off by the flood' },
      ...only(w.has('divers-ready'), { id: 'divers', text: 'The divers from the Nine Locks.', why: 'Open a way under the mill' }),
    ]);
    w.flag('crew-' + crew.id);
    await d.say(null, crew.id === 'riggers' ? 'Nine volunteers. Ninety sections of bridge. The last man has to sit on a box of bolts.'
      : crew.id === 'operators' ? 'Nine volunteers. Nine little switchboards. Luz slips a photograph of a woman in a wedding dress under the glass of hers.'
      : 'Nine volunteers. They come up through the storm drain, wringing their hair out in a bucket.');
    await d.say(GIRL, 'That’s thirty. Now go to the yard and find your teacher. ' + (w.has('ripe-pear') ? 'I’m the one with the sticky hands.' : 'I’m the one in the big hat.'));
    w.flag('thirty-names');
    w.did('Thirty adults signed up for the school train. ' + (crew.id === 'riggers' ? 'Kavi packed a bridge.' : crew.id === 'operators' ? 'Luz is bringing the switchboards.' : 'Fin sent nine divers.'));
  },
};
