import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Cast } from '../rules/monster';
import type { ActingShot, Chapter, Director, Speaker } from './director';
import { CITY_ACT, SYLVIE, here } from './number-six';
import { TRAVELLER, as, only } from './people';
import { BUNDLED_MAY, passengers } from './rescue';
import type { Mate, World } from './world';

export const BIRDIE: Required<Speaker> = {
  name: 'Driver Bell', look: { ...TRAVELLER, hair: '#33242b', cloth: '#376575', accent: '#f0b354', scale: 0.76, features: ['braids', 'driver-jacket', 'cap'] },
};

export async function deliver(d: Director, w: World, m: Mate, deed: string, response: string, acting?: ActingShot) {
  if (!w.once('delivered-' + m)) return;
  w.did(deed);
  w.regard(m, 1);
  if (w.along(m)) await d.say({ ...as(m), acting }, response);
}

async function hounds(d: Director, w: World) {
  const cast: Cast[] = [
    { id: 'ticket-hound', name: 'Clancy', hp: 32 }, { id: 'ticket-hound', name: 'Chad', essential: true },
    { id: 'ticket-hound', name: 'Seventeen' }, { id: 'ticket-hound', round: 2 },
  ];
  const sites = [{ x: 7, y: 3 }, { x: 15, y: 10 }] as const;
  await d.signals(sites.map(at => ({ at, lit: false })));
  await d.meet(cast);
  await d.look({ x: 14, y: 5 }, 0.7, { acting: 'hound-ticket' });
  await d.say(null, 'A steel dog has a yellow ticket between its teeth. Click. A perfect little circle of paper falls out.');
  await d.look({ x: 14, y: 5 }, 0.68);
  await d.say({ ...SYLVIE, addressParty: true }, 'Ticket hounds. I used to carry a pocketful of tickets just to get to the staff room. Mind your fingers.');
  await d.look({ x: 16.7, y: 4.61 }, 0.61);
  const choice = await d.choose(null, 'Turn both lamps green to stop the tram.', [
    ...only(w.has('blue-whistle'), { id: 'call-clancy', text: 'Whistle Clancy home.' }),
    { id: 'dog-test', text: 'Ask Sylvie for a ticket.' },
    ...only(w.has('suds-scrapped'), { id: 'motor', text: 'Short them like the washers.' }),
    { id: 'dog-race', text: 'Fight · Race them to the lamps.' },
  ]);
  let fight = choice.id === 'dog-race';
  if (choice.id === 'dog-test') {
    await d.look({ x: 6, y: 3 }, 0.58, { acting: 'pocket-fares' });
    await d.say(null, 'Sylvie turns out her pockets. An old ticket with three holes. A biscuit in greaseproof paper. One clean yellow ticket. A metal nose bumps your elbow.');
    const bait = await d.choose({ name: 'Sylvie’s pockets', acting: 'pocket-fares' }, 'What do you toss across the pit?', [
      { id: 'holes', text: 'The punched ticket.' },
      { id: 'biscuit', text: 'The biscuit.' },
      { id: 'blank', text: 'The unpunched ticket.' },
    ]);
    if (bait.id === 'blank') {
      w.flag('hound-friend');
      await d.look({ x: 14, y: 5 }, 0.7, { acting: 'hound-ticket' });
      await d.say(null, 'The dog catches it in midair. Click. It offers you the ticket again. There’s room for six more holes.');
      await d.look({ x: 6, y: 3 }, 0.52);
      await d.say(SYLVIE, 'I’ll get the far lamp. Keep throwing till they’re both green.');
    } else {
      await d.look({ x: 16.7, y: 4.61 }, 0.61);
      await d.say(null, bait.id === 'holes' ? 'The dog sniffs each hole carefully and hands the ticket back.' : 'The dog punches a tidy little circle out of the wrapper. It leaves the biscuit.');
      const again = await d.choose(SYLVIE, 'Try the clean one. They like to feel useful.', [
        { id: 'clean', text: 'Hold out the clean ticket.' }, { id: 'bolt', text: 'Make a run for the lights.', why: 'Fight the hounds' },
      ]);
      fight = again.id === 'bolt';
      if (!fight) await d.say(null, 'The ticket comes back full of holes. Clancy supervises each throw. You get to the second signal just as the last corner goes.');
    }
  }
  let fetcher: string | undefined;
  if (fight) {
    await d.say(SYLVIE, 'Take my roll. One ticket a round. Get both lamps green or put the hounds out of action.');
    await d.say(SYLVIE, 'Feed a ticket to a gold lamp or throw it to a hound. They’ll deliver it for you. I’m going under the tram.');
    await d.crowd([]);
    const ride = await d.fight(cast, { kind: 'signal', fetch: true, sites });
    w.afterFight(ride);
    fetcher = ride.fetcher;
    w.flag('hound-race');
  } else {
    if (choice.id === 'call-clancy') {
      w.flag('clancy-home');
      w.flag('hound-friend');
      await d.look({ x: 13.7, y: 6.4 }, 0.83, { acting: { sleeve: 'whistle' } });
      await d.say(null, 'Two short whistles. You’re halfway through the long one when Clancy knocks you flat. Two square dents in your sleeve.');
      await d.say({ ...SYLVIE, acting: 'clancy-home' }, 'Clancy? Oh, you great lump. You’d let me carry you down the stairs, then race me back to the top.');
      await d.look({ x: 11, y: 4 }, 0.58, { acting: 'clancy-lead' });
      await d.say(null, 'Sylvie gives him the whole whistle. Clancy races off, noses both lamps green and comes back with a lead in his mouth.');
      w.did('Clancy remembered the way home. He brought his own lead.');
    }
    if (choice.id === 'motor') await d.say(null, 'There’s a flash of light. The dog folds its feet under itself. Both signals go green.');
    await d.meet([]);
  }
  await d.look({ x: 9.5, y: 3.5 }, 0.87);
  await d.signals(sites.map(at => ({ at, lit: true })));
  await d.showObject('tram-stopped', true);
  w.flag('tram-stopped');
  if (fetcher) {
    w.flag('hound-friend');
    w.flag('yellow-dot');
    await d.crowd([here(SYLVIE, 'sylvie', 10, 4, 9, 4), here({ name: fetcher, look: MONSTER_LOOKS['punch-dog']! }, 'messenger', 9, 4, 10, 4)]);
    await d.look({ x: 10, y: 4.3 }, 0.89);
    await d.say(null, fetcher + ' comes back with the little circle of paper. A cold metal nose presses it into your palm.');
    await d.say(SYLVIE, 'Keep that. Next time you need a hole, you know who to ask.');
    w.did(fetcher + ' brought you the bit from the middle of the ticket. You’ve got a friend at the depot.');
  }
}

async function walkway(d: Director, w: World) {
  const sylvie = here(SYLVIE, 'sylvie', 10, 4, 9, 4);
  await d.crowd([sylvie]);
  if (w.has('city-brake')) {
    await d.regroup([{ x: 11, y: 6 }, { x: 11, y: 7 }, { x: 10, y: 8 }, { x: 11, y: 8 }]);
    await d.look({ x: 5.05, y: 6 }, 0.85);
    await d.showObject('pit-bridge', true);
    await d.say(null, 'The rollers stop. A steel walkway slides across the pit towards the open doors of Car Three.');
    await d.look({ x: 9.5, y: 5.1 }, 0.66);
    await d.say(SYLVIE, 'The service tunnel goes up to the street. No handrail past the bend. I’ll see them round it.');
    const help = await d.choose(SYLVIE, 'How will the last car know it’s safe?', [
      ...only(w.has('tapping-back'), { id: 'pass-taps', text: 'Tap our signal on the rail.' }),
      ...only(w.has('empty-cabs') || w.has('cold-air'), { id: 'pa', text: 'Use the cab loudspeaker.' }),
      { id: 'lantern', text: 'Light the steps. I’ll walk back.' },
    ]);
    w.flag('walk-' + help.id);
    await d.showObject('exit-lights', true);
    await d.look({ x: 4.45, y: 6 }, 0.86);
    if (help.id === 'pass-taps') {
      await d.cue('knock');
      await d.say(null, 'You tap out your count from Plover Street. A wedding ring strikes the rail in answer. By the time you light the stairs the whole handrail is humming.');
    } else if (help.id === 'pa') {
      await d.say(null, w.has('cold-air') ? 'The brass key from the hatch fits. You turn it and the headlamp lights the stairs.'
        : w.has('measured-taps') ? 'Two empty seats in every car. The key is still in the switch. You turn the headlamp on.'
        : 'Ilyrene was right. The cab is empty. The key is still in the switch. You turn it and the headlamp lights the stairs.');
      await d.say(null, 'Your voice comes out of the ceiling in twelve cars at once. “You can get off now.”');
    } else await d.say(null, 'By the last car you’ve answered the same question a hundred times. Yes, you say again. I’ll stay till you’re out.');
    const landing = [{ x: 10, y: 4 }, { x: 9, y: 5 }, { x: 9, y: 4 }, { x: 10, y: 6 }];
    const queue = passengers().slice(0, 4).map((rider, i) => ({ ...rider, at: landing[i]!, facing: { x: 9, y: 6 } }));
    await d.crowd([here(SYLVIE, 'sylvie', 10, 5, 9, 6), ...queue, here(BUNDLED_MAY, 'may', 9, 6, 10, 5)]);
    await d.showObject('cross-pit', true);
    await d.look({ x: 9.25, y: 5.95 }, 0.6);
    await d.say(BUNDLED_MAY, 'Has anybody seen a little red case? I sent it on ahead in sixty-four.');
    if (w.has('flowers-claim')) {
      w.flag('flowers-sent');
      await d.showObject('depot-case', true);
      await d.say(null, 'Your ticket fits the brass slot on the baggage rack. May sets her case on the landing and counts the jars by touch. All six.');
    }
    await d.say(null, 'May Flowers is the last one up the steps. Twelve empty cars still jam the lift under Plover Street.');
    await d.showObject('depot-case', false);
    await d.look({ x: 9.5, y: 3.5 }, 0.87);
    w.flag('riders-walked');
    w.flag('lift-jammed');
    w.did('You walked everyone out through the service tunnel. The empty train blocks the street lift.');
  } else if (w.has('city-divide')) {
    await d.say(null, 'The rollers fall silent. Below the tram, in one of four cars full of luggage, something’s still humming.');
    if (w.has('flowers-claim')) {
      w.flag('flowers-sent');
      await d.say(null, 'The umbrella on your ticket matches a little red case by the door. One person on each step, hand to hand, all the way up to May.');
    }
    await d.look({ x: 10, y: 4 }, 0.44);
    const send = await d.choose({ ...SYLVIE, addressParty: true }, 'Luz has the passengers upstairs. We’ve got their things. The dumbwaiter takes one sack. What do we send up?', [
      { id: 'labels', text: 'The luggage tags, in order.' },
      { id: 'letters', text: 'Sixty years of mail.' },
    ]);
    w.flag('sack-' + send.id);
    await d.look({ x: 10, y: 4 }, 0.54, { acting: send.id === 'labels' ? 'claim-37' : 'postman-letter' });
    await d.say(null, send.id === 'labels' ? 'You chalk a number on each case. Thirty-seven claim slips come back down. The last one sticks to your thumb.'
      : 'There’s a letter for the postman. It smells of clover and the flap’s stuck down with wax. You put it on top.');
    w.did(send.id === 'labels' ? 'Luz is matching luggage tags to owners upstairs.' : 'You sent sixty years of letters up to the market.');
  } else if (w.has('city-roof')) {
    await d.say(SYLVIE, 'Hear that whine? The brake up on the roof. They’ll be there all night unless we lock it from this end.');
    await d.say(null, 'Sylvie fits a steel bar through the wheel. Overhead the whine stops. A boot heel taps twice in thanks.');
    w.flag('crew-off');
    w.did('You took the strain off the roof brake. Kavi’s crew can go home.');
  } else {
    await d.say(null, 'Where the lift came down, the roof of the depot is open to the sky. A single tile comes loose. Sylvie catches it.');
    await d.say(SYLVIE, 'My bathroom. The blue ones were half price. Look, you can see where I went wrong with the grout.');
    w.flag('last-tile');
  }
}

export const DEPOT: Chapter = {
  id: 'depot', title: 'The Rolling Road', place: CITY_ACT,
  lead: w => w.has('tram-stopped') ? 'Find the driver of the school tram.'
    : w.has('city-brake') ? 'Stop the tram to open the walkway for the stranded passengers.' : 'Stop the tram and find out who enrolled Ada.',
  async play(d, w) {
    await d.scene('depot', 'night');
    await d.crowd([here(SYLVIE, 'sylvie', 6, 3, 10, 2)]);
    await d.look({ x: 8.95, y: 0.88 }, 0.97);
    await d.say(null, 'A green tram is doing forty miles an hour on four red rollers. It hasn’t moved an inch.');
    await d.look({ x: 6, y: 3 }, 0.58);
    await d.say({ ...SYLVIE, addressParty: true }, 'Ada turns nine on Saturday. They’ve put her down for driving school. I didn’t sign this form.');
    if (w.has('city-brake')) {
      await d.showObject('stalled-train', true);
      const train = { x: 3.63, y: 5.3 };
      await d.look(train, 1.05, { line: 1, at: train, wide: 1.05 });
      await d.say(SYLVIE, 'There’s the passenger train, across the pit. Stop the green tram and a walkway slides out. Then we can get everyone off.');
    }
    if (w.has('bag-home')) {
      await d.look({ x: 8.5, y: 3 }, 1.07, { acting: 'both-forms' });
      await d.say(null, 'The handwriting on Ada’s form matches the slip in Sylvie’s school bag. Even the little blot where the pen caught on the B.');
    }
    await hounds(d, w);
    await d.look({ x: 9.5, y: 3.5 }, 0.87);
    await walkway(d, w);
    await d.crowd([here(SYLVIE, 'sylvie', 9, 4, 10, 3),
      { ...here(BIRDIE, 'driver', 10, 3, 9, 4), holding: { main: 'pipe-wrench' } }]);
    await d.look({ x: 9.5, y: 3.29 }, 0.45);
    await d.say(null, 'A girl in a blue coat steps down from the cab. The wrench she’s carrying is nearly as long as her arm.');
    await d.say(BIRDIE, 'You made me miss my stop.');
    if (w.has('carry-brannoch')) {
      await d.look({ x: 10, y: 4 }, 0.45, { acting: { pedalBlocks: 'stamp' } });
      await d.say(null, 'She’s been driving on tiptoe. You buckle Brannoch’s blocks over her shoes. She stamps each foot. Once, then very fast, like a dancer.');
      if (w.along('brannoch')) await d.look({ x: 10, y: 4 }, 0.45, { acting: { pedalBlocks: 'fit' } });
      await deliver(d, w, 'brannoch', 'Brannoch’s pedal blocks fit the school driver.', 'A thumb’s width to spare at the toe. That bit’s for next year.');
      await d.say({ ...BIRDIE, acting: { pedalBlocks: 'keep' } }, 'Can I keep these? There’s a window in the classroom I’d like to see out of.');
    }
    const pair = { x: 9.46, y: 3.33 };
    const together = () => d.look(pair, 0.34, { line: 1, at: pair, wide: 0.34 });
    await together();
    await d.say({ ...SYLVIE, to: BIRDIE }, 'What’s your name?');
    await together();
    await d.say({ ...BIRDIE, to: SYLVIE }, 'Sylvie Bell. Nine last Saturday. My dad’s waiting upstairs.');
    await d.look(pair, 0.34, { acting: 'matching-hands' });
    await d.say(null, 'The girl rubs the back of her left hand. Without looking down, Sylvie starts rubbing the same spot.');
    await together();
    await d.say({ ...SYLVIE, to: BIRDIE }, 'I put my hand through a window at nine. Dad sat up half the night picking out the glass.');
    await together();
    await d.say({ ...BIRDIE, to: SYLVIE }, 'He hasn’t yet.');
    w.flag('met-driver');
    w.did('A nine-year-old driver in the depot gave her name as Sylvie Bell. Her school trip is still going.');
    w.grow(await d.grow());
  },
};
