import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Cast } from '../rules/monster';
import type { Chapter, Director, Speaker } from './director';
import { CITY_ACT, SYLVIE, here } from './number-six';
import { TRAVELLER, as, only } from './people';
import { FLOWERS, passengers } from './rescue';
import type { Mate, World } from './world';

export const BIRDIE: Required<Speaker> = {
  name: 'Driver Bell', look: { ...TRAVELLER, hair: '#33242b', cloth: '#376575', accent: '#f0b354', scale: 0.76, features: ['braids', 'driver-jacket', 'cap'] },
};

export async function deliver(d: Director, w: World, m: Mate, deed: string, response: string) {
  if (!w.once('delivered-' + m)) return;
  w.did(deed);
  w.regard(m, 1);
  if (w.along(m)) await d.say(as(m), response);
}

async function hounds(d: Director, w: World) {
  const cast: Cast[] = [
    { id: 'ticket-hound', name: 'Clancy', hp: 32 }, { id: 'ticket-hound', name: 'Chad', essential: true },
    { id: 'ticket-hound', name: 'Seventeen' }, { id: 'ticket-hound', round: 2 },
  ];
  await d.meet(cast);
  await d.look({ x: 13.7, y: 6.4 }, 1.1);
  await d.say(null, 'A steel dog trots out from under the tram. A scrap of yellow paper flutters down. The dog snaps a neat round hole in it and sits.');
  await d.say(SYLVIE, 'Ticket hounds. Keep your fingers out of those jaws. We need both green lights before the tram will stop.');
  const choice = await d.choose(SYLVIE, 'I used to keep a pocketful of old tickets just to get to the staff room.', [
    ...only(w.has('blue-whistle'), { id: 'call-clancy', text: 'Whistle twice, then hold the last note. “Come home, Clancy.”', why: 'The blue record from the Works' }),
    { id: 'dog-test', text: 'Show me what’s in your pockets. I’ll draw them off.', why: 'Work out what the hounds want' },
    ...only(w.has('suds-scrapped'), { id: 'motor', text: 'Look for the same weak spot as the washers. Bridge the contacts.', why: 'You know how to stop a runaway machine' }),
    { id: 'dog-race', text: 'Race them to the lamps. Have you got any tickets left?', why: 'Fight · Turn both signals green or defeat the hounds' },
  ]);
  let fight = choice.id === 'dog-race';
  if (choice.id === 'dog-test') {
    await d.say(null, 'An old ticket with three holes. A clean yellow ticket. A biscuit wrapped in greaseproof paper. The dog noses at your hand.');
    const bait = await d.choose(null, 'What do you throw down the inspection pit?', [
      { id: 'holes', text: 'The ticket with three holes.' },
      { id: 'biscuit', text: 'The biscuit.' },
      { id: 'blank', text: 'The unpunched ticket.' },
    ]);
    if (bait.id === 'blank') {
      w.flag('hound-friend');
      await d.say(null, 'The dog catches the ticket in midair. A click. It comes trotting back to drop the ticket at your feet. There’s room for at least six more holes.');
      await d.say(SYLVIE, 'I’ll take the far light. Keep throwing.');
    } else {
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
    await d.say(SYLVIE, 'Take my ticket roll. Give it a tug. There! You get another one every time the bell goes.');
    await d.say(SYLVIE, 'Feed a ticket to each gold lamp. Or throw it to a hound. They know where it goes. I’ll get under the tram.');
    await d.crowd([]);
    const ride = await d.fight(cast, { kind: 'signal', fetch: true, sites: [{ x: 7, y: 3 }, { x: 15, y: 10 }] });
    w.afterFight(ride);
    fetcher = ride.fetcher;
    w.flag('hound-race');
  } else {
    if (choice.id === 'call-clancy') {
      w.flag('clancy-home');
      w.flag('hound-friend');
      await d.look({ x: 13.7, y: 6.4 }, 0.83, { acting: { sleeve: 'whistle' } });
      await d.say(null, 'The dog runs at you so hard you have to sit down. Its front paws make two square dents in your coat.');
      await d.say(SYLVIE, 'Clancy? Oh, you great lump. I used to have to carry you down the stairs.');
      await d.say(null, 'She whistles again. Clancy races the length of the tram, noses both lamps green and comes back with a lead in his mouth.');
      w.did('Clancy remembered the way home. He brought his own lead.');
    }
    if (choice.id === 'motor') await d.say(null, 'There’s a flash of light. The dog folds its feet under itself. Both signals go green.');
    await d.meet([]);
  }
  await d.look({ x: 9.5, y: 3.5 }, 0.87);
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
    await d.say(null, 'The rollers stop. A steel walkway slides across the inspection pit. You can see all the way down Car Three.');
    await d.look({ x: 9.5, y: 5.1 }, 0.66);
    await d.say(SYLVIE, 'We can walk them up through the service tunnel. There’s no handrail past the first bend.');
    const help = await d.choose(SYLVIE, 'I need a light on the stairs. And somebody to tell the back of the train that the front is moving.', [
      ...only(w.has('tapping-back'), { id: 'pass-taps', text: 'Tap out the message on the rail. They know us.' }),
      ...only(w.has('empty-cabs') || w.has('cold-air'), { id: 'pa', text: 'Get into the empty cab. Use the loudspeaker.' }),
      { id: 'lantern', text: 'Light the stairs with the tram lamps. I’ll walk to the last car.' },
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
    await d.crowd([here(SYLVIE, 'sylvie', 10, 5, 9, 6), ...queue, here(FLOWERS, 'may', 9, 6, 10, 5)]);
    await d.showObject('cross-pit', true);
    await d.look({ x: 9.25, y: 5.95 }, 0.6);
    await d.say(FLOWERS, 'I sent my bag on ahead in sixty-four. Has anybody seen a little red case?');
    if (w.has('flowers-claim')) {
      w.flag('flowers-sent');
      await d.showObject('depot-case', true);
      await d.say(null, 'Your ticket fits the brass slot on the baggage rack. May sets her case on the landing and counts the jars by touch. All six.');
    }
    await d.say(null, 'May Flowers is the last one up the steps. The train sits empty under Plover Street. The lift won’t run again with twelve cars wedged in it.');
    await d.showObject('depot-case', false);
    await d.look({ x: 9.5, y: 3.5 }, 0.87);
    w.flag('riders-walked');
    w.flag('lift-jammed');
    w.did('You walked everyone out through the service tunnel. The empty train blocks the street lift.');
  } else if (w.has('city-divide')) {
    await d.say(null, 'Beyond the tram, four luggage cars rest on a slope. Someone has already opened the nearest door a crack.');
    if (w.has('flowers-claim')) {
      w.flag('flowers-sent');
      await d.say(null, 'The umbrella on your ticket matches a little red case by the door. One person on each step, hand to hand, all the way up to May.');
    }
    const send = await d.choose(SYLVIE, 'We can send a sack up to Luz on the dumbwaiter. Just the one. What do we put in it?', [
      { id: 'labels', text: 'Every luggage tag, in order. People can claim their things.' },
      { id: 'letters', text: 'The post. Sixty years is long enough.' },
    ]);
    w.flag('sack-' + send.id);
    await d.say(null, send.id === 'labels' ? 'You number each case in chalk. On the way back down the sack contains thirty-seven claim slips.'
      : 'You find one addressed to the postman. You put it on top.');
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
    await d.look({ x: 8.5, y: 3 }, 1.07);
    await d.say(null, 'The wheels of a green tram are doing forty miles an hour. Underneath them, four red rollers spin in the opposite direction. The tram hasn’t moved an inch.');
    await d.say(SYLVIE, 'Ada turns nine on Saturday. I didn’t sign this. I wouldn’t let them take her.');
    if (w.has('city-brake')) {
      await d.showObject('stalled-train', true);
      await d.look({ x: 2.6, y: 5.7 }, 0.93);
      await d.say(SYLVIE, 'There’s the passenger train, across the pit. When those wheels stop a walkway slides out. We can get them out.');
    }
    if (w.has('bag-home')) {
      await d.look({ x: 8.5, y: 3 }, 1.07, { acting: 'both-forms' });
      await d.say(null, 'The handwriting on Ada’s form matches the slip in Sylvie’s school bag. Even the little blot where the pen caught on the B.');
    }
    await hounds(d, w);
    await d.look({ x: 9.5, y: 3.5 }, 0.87);
    await walkway(d, w);
    await d.crowd([here(SYLVIE, 'sylvie', 10, 4, 9, 3), here(BIRDIE, 'driver', 9, 3, 10, 4)]);
    await d.look({ x: 9.5, y: 3.5 }, 0.66);
    await d.say(null, 'The cab opens. A girl in a blue coat climbs down backwards. She puts a wrench through her belt and turns around.');
    await d.say(BIRDIE, 'You made me miss my stop.');
    if (w.has('carry-brannoch')) {
      await d.say(null, 'She’s been driving on tiptoe. You buckle Brannoch’s blocks over her shoes. She stamps each foot. Once, then very fast, like a dancer.');
      await deliver(d, w, 'brannoch', 'Brannoch’s pedal blocks fit the school driver.', 'A little room to grow into. Best leave it.');
      await d.say(BIRDIE, 'Can I keep these? There’s a window in the classroom I’d like to see out of.');
    }
    await d.say(SYLVIE, 'What’s your name?');
    await d.say(BIRDIE, 'Sylvie Bell. Nine last Saturday. My dad’s waiting upstairs.');
    await d.say(null, 'Sylvie takes a long, careful look at the child. They’re both rubbing the same spot on the back of their left hand.');
    await d.say(SYLVIE, 'I remember putting my hand through that window. I remember my dad taking the glass out.');
    await d.say(BIRDIE, 'He hasn’t yet.');
    w.flag('met-driver');
    w.did('A nine-year-old driver in the depot gave her name as Sylvie Bell. Her school trip is still going.');
    w.grow(await d.grow());
  },
};
