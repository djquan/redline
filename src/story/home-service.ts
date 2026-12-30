import { nightCounter } from './night-counter';
import { anHour } from './an-hour';
import { workCar, yellowDog, type WorkCar } from './work-car';
import { windowSign } from './window-sign';
import { welcome } from './welcome';
import { firstName, MATES } from './companions';
import type { Bystander, Chapter, Director, Speaker } from './director';
import { student } from './driving';
import { supperGift, supperNews } from './playground';
import { directions, markedLoad } from './hill-map';
import { LAST_STOPS } from './last-word';
import { isEnding, type End } from './letters';
import { reflection } from './long-distance';
import { HOME_SELA, MILLER } from './low-fell';
import { LUZ } from './market';
import { here } from './number-six';
import { JOAN, platform, sleeve } from './other-side';
import { as, DENISE, TRAVELLER, VELL } from './people';
import { BARBARA, lastDelivery, dressMarket } from './porchlight';
import { FLOWERS } from './rescue';
import { FOURTH_ACT } from './school';
import { PORTER_NUMBER, gift, service } from './services';
import type { World } from './world';

const late: Required<Speaker> = {
  name: 'The man with the suitcase', look: { ...TRAVELLER, cloth: '#46666f', hair: '#dcd3bc', features: ['glasses', 'beard'] },
};

const dog: Required<Speaker> = {
  name: 'The yellow dog', look: { ...TRAVELLER, body: 'wolf', tint: '#ebb345', scale: 0.81, features: ['floppy-ears'] },
};

async function lastCall(d: Director, w: World) {
  const em = reflection(w);
  await d.scene('market', 'night', 'solo');
  await dressMarket(d, w);
  await d.showObject(`service-${service(w.tale.flags) ?? 'calls'}`, true, false);
  const desk = here(LUZ, 'luz', 4, 5, 2, 6);
  await d.regroup([{ x: 3, y: 7 }]);
  await d.crowd([here(em, 'em', 4, 6, 3, 7), desk]);
  await d.look({ x: 3.5, y: 6.5 }, 0.44);
  const goodbye = await d.choose({ ...em, acting: 'say-goodbye' }, 'The man with the suitcase got through. He’s on his way. Will you be all right getting back?', [
    { id: 'send-sign', text: '“I’ll let you know when I get there. Watch the window.”' },
    { id: 'stay-minute', text: '“In a minute. I don’t think we’ve ever said goodbye.”' },
  ]);
  w.flag(goodbye.id);
  if (goodbye.id === 'stay-minute') {
    await d.say({ ...em, acting: 'mirror-hands' }, w.has('em-family') ? 'Goodbye, then. I’ve always wanted to be the one who says, “Take a coat.”'
      : w.has('em-local') ? 'Goodbye. If you ever need me, ask for Luz. She can wake me up with that pillowcase.'
      : 'Goodbye, old friend. When I used to say it with you, I never knew who we were saying it to.');
    const traded = w.has('swap-boot');
    await d.look({ x: 3.2, y: 6.3 }, 0.7, { acting: traded ? 'em-changes' : 'you-change' });
    await d.say(null, 'You offer your right hand. Em offers their left. ' + (traded
      ? 'Em changes hands first. “You gave up your right boot,” they say. “My turn.”'
      : 'You change hands. For the first time in your life you get to shake hands with your reflection.'));
  } else await d.say({ ...em, acting: 'say-goodbye' }, 'I’ll be looking. If there’s somebody else in the way, get them to pass it on.');
  await d.walk('extra-em', [{ x: 5, y: 3 }, { x: 6, y: 2 }]);
  const guests: Bystander[] = [desk, here(late, 'traveller', 12, 4, 13, 4)];
  await d.crowd(guests);
  const visitor = { ...late, acting: 'off-the-glass' as const };
  await d.look({ x: 12.3, y: 4 }, 0.7, { acting: 'read-hand' });
  await d.say(null, 'By the time you reach the other end of the market, a man is standing by the luggage cart. He’s written ' + PORTER_NUMBER + ' on the palm of his hand.');
  if (w.has('pa-doors') || w.has('pa-seat') || w.has('lost-wood')) {
    const hat = w.has('lost-wood');
    await d.crowd([...guests, here(dog, 'yellow', 13, 5, 12, 4)]);
    await d.say({ ...late, acting: hat ? 'woolly-hat' : 'one-more' }, hat
      ? 'This fellow brought me all the way here. Won’t let me touch that little red woolly hat. Is it yours?'
      : w.has('pa-seat') ? 'I heard that announcement and had a look under my seat. Two yellow eyebrows. I said, “Is this your stop?”'
      : 'That voice said to look back. Good thing I did. There he was holding the door with his nose. I let him through.');
    await d.look({ x: 13, y: 5 }, 0.6, { acting: 'scratch-ears' });
    await d.say(null, hat ? 'Inside the hat, your name in backwards stitches. You bury your hands in the fur behind his ears. He smells of the woods.'
      : 'You scratch behind his ears. “Next stop, Low Fell,” you tell him. At the word “stop” he stands on your foot.');
    w.flag('yellow-dog');
  }
  const sign = welcome(w.tale);
  if (sign && w.has('loft-chalk')) {
    const address = w.has('moved-street') ? 'Above the laundry on Eighth.' : 'Over on Plover Street.';
    await d.say(visitor, 'They told me to look for a ' + sign.symbol + '. I saw one from the other side of the glass at Number Six last night. ' + address + ' A little girl drew it in the steam for me.');
  }
  const present = gift(w.tale.flags);
  await d.say(visitor, present === 'quilt' ? 'They said there’s a place over the bakery. I can smell it from here. I wonder if I’ll be able to sleep.'
    : present === 'directory' ? 'Do you know the way up to the clock? I’m told there’s a lady wants bees on her roof. I’ve got the suit with me.'
    : 'I was walking the wrong way till the red light came on. Did you know you can see it in the glass from both sides?');
  const meal = nightCounter(w.tale);
  if (meal) {
    const at = { x: 10.28, y: 1.98 };
    await d.look(at, 0.34);
    await d.walk('extra-traveller', [{ x: 9, y: 3 }, { x: 9, y: 2 }]);
    await d.say(null, meal.first);
    if (meal.id === 'counter-tea') await d.look(at, 0.34, { acting: 'blue-sailboat' });
    await d.say(late, meal.answer);
    w.flag('counter-open');
    if (meal.id === 'counter-road') {
      const boy = { name: 'The boy from the window', look: { ...TRAVELLER, hair: '#391e16', cloth: '#d85d3d', scale: 0.69, features: ['cap' as const] }, holding: { off: 'green-apple' } };
      await d.crowd([desk, here(late, 'traveller', 9, 2, 10, 2), here(boy, 'apple-boy', 11, 2, 10, 2),
        ...(w.has('yellow-dog') ? [here(dog, 'yellow', 13, 5, 12, 4)] : [])]);
      await d.walk('extra-apple-boy', [{ x: 10, y: 2 }]);
      await d.look({ x: 9.48, y: 2.04 }, 0.35);
      await d.say(null, 'A small hand comes through the glass. The apple goes into it. Then the rest of the boy steps through.');
    } else {
      const tea = meal.id === 'counter-tea';
      await d.look(at, 0.34, { acting: tea ? 'last-drop' : 'eleven-sneezes' });
      await d.say(null, tea ? 'You both look. There’s a fish.' : 'Eleven sneezes. By the sixth he’s laughing too hard to get his handkerchief out.');
    }
  }
  w.flag('first-arrival');
}

async function lendCar(d: Director, w: World): Promise<WorkCar> {
  await d.look({ x: 7.42, y: 5.26 }, 0.55);
  const use = await d.choose({ ...MILLER, acting: 'lend-car' }, 'We get to keep Car Two till the village dries out. Once we’ve got the seats out, what shall we put in?', [
    { id: 'car-kitchen', text: 'A kitchen. Feed everyone who comes to help.' },
    { id: 'car-repairs', text: 'A repair shop. See what we can save from the flood.' },
    { id: 'car-dance', text: 'Nothing. That’s a perfectly good dance floor.' },
  ]);
  const car = workCar(use.id)!;
  w.flag(use.id);
  await d.showObject(`car-${car}`, true);
  await d.look({ x: 6.55, y: 0.82 }, 0.53);
  if (car === 'kitchen') {
    await d.say(null, 'Pella hangs a ladle out of the window. Before she can get the stove aboard, six people have joined the queue.');
    w.did('You fitted out Car Two as a kitchen for Low Fell.');
  } else if (car === 'repairs') {
    await d.say(null, 'The clockmaker offers his tools in exchange for the first repair. His kitchen chair. He’s tired of eating uphill.');
    w.did('You opened a repair shop on Car Two for the people of Low Fell.');
  } else {
    await d.say(null, 'Pella’s picked out her partner. The broom. By the end of the first waltz they’ll have all the sawdust off the floor.');
    w.did('You gave Low Fell a dance hall in Car Two.');
  }
  if (w.has('yellow-dog')) {
    await d.look({ x: 8.28, y: 5.45 }, 0.46, { acting: 'lend-car' });
    await d.say(null, yellowDog[car]);
  }
  await d.look({ x: 8.4, y: 4 }, 0.98);
  return car;
}

async function oneShift(d: Director, w: World) {
  await d.scene('runout', 'night', 'solo');
  await d.showObject('adult-board', true, false);
  await d.showObject('last-brake', true, false);
  const pupil = student(w);
  const crew: Bystander[] = [here(FLOWERS, 'flowers', 10, 3, w.has('one-each') ? 10 : 7, w.has('one-each') ? 4 : 6), here(MILLER, 'pella', 7, 5, 9, 4)];
  if (w.has('one-each')) crew.push({ ...here(BARBARA, 'barbara', 10, 4, 10, 3), holding: { off: 'truck-book' } });
  if (w.has('yellow-dog')) crew.push(here(dog, 'yellow', 8, 5, 8, 6));
  if (pupil) crew.push(here(pupil, 'pupil', 12, 4, 9, 4));
  await d.regroup([{ x: 6, y: 6 }]);
  await d.crowd(crew);
  await d.showObject('flowers-case', true);
  await d.look({ x: 11.84, y: 0.12 }, 0.4);
  await d.say(null, 'One more stop before you go. The school train is taking a work party back to Low Fell. There’s a new sign on the first car. ADULTS ONLY.');
  if (w.has('print-bike') || w.has('print-bell')) {
    await d.look({ x: 8, y: 4 }, 1.21, { acting: { stationPrint: w.has('print-bike') ? 'reply-bike' : 'reply-bell' } });
    if (w.has('print-bike')) await d.say(null, 'Four replies pinned under Mila’s ad. The last one says, “I can run backwards, so you can see I’m still there.”');
    else {
      await d.cue('bell');
      await d.say(null, 'Salt’s correction is pasted up by the steps. Before they board, the drivers go to the last car to test the bell. Someone waits up front to answer.');
      await d.cue('all-clear');
    }
  }
  await d.look({ x: 9.9, y: 3.64 }, 0.57);
  await d.say(FLOWERS, w.has('terms-pairs') ? w.has('one-each') ? 'Barbara drove us here. We had our first row about where to park.'
    : w.has('market-box') ? 'I’m picking my sister up after her shift. We’ve agreed we can get as far as the first stop without a row.'
    : 'I rang my sister. We had our first row before I’d finished giving her the directions. She’s coming.'
    : w.has('terms-public-roll') ? 'We took the vote. One wanted off. Had three offers of a replacement before I got round to asking.'
    : 'First page of the book’s full. I’ve put a rubber on the other end of the pencil. If you change your mind, you rub your own name out.');
  if (w.has('flowers-claim') || w.has('flowers-witness') || w.has('cut-cars') || w.has('city-brake') || w.has('city-divide')) {
    await d.look({ x: 9.01, y: 3.15 }, 0.39);
    await d.say(null, w.has('flowers-sent') ? 'On the little red case, your half of the umbrella ticket. May has stitched the two halves back together.'
      : w.has('city-divide') || w.has('city-brake') ? 'The red case sits on a crate beside May. “I went back for him,” she says. “Took the train down myself.”'
      : 'A little red case sits beside May. You know the umbrella on the tag. She turns both keys at once.');
    await d.showObject('flowers-open', true);
    await d.look({ x: 9.01, y: 3.15 }, 0.39, { acting: 'sixth-jar' });
    await d.say(null, 'Five jars of garden soil, each wrapped in a sock. In the sixth, her husband’s ashes. He wrote his own name on the tape. ROY.');
    await d.look({ x: 9.41, y: 3.43 }, 0.66);
    await d.say(FLOWERS, 'Roy used to say, “The day they let you drive, I’ll sit up front.” Well, scoot over, sweetheart. I’ll need to get at the brake.');
    w.flag('flowers-home');
  }
  await lastDelivery(d, w);
  const car = await lendCar(d, w);
  if (w.has('sent-launch')) await d.say(FLOWERS, 'Those boatmen got her loose. They’ve made a start on the bridge, too. What do you feed a turtle that size?');
  else if (w.has('ferry-river')) await d.say(FLOWERS, 'She didn’t charge the boats a penny. Went round after and collected a lettuce from each.');
  else if (w.has('ferry-hill')) await d.say(MILLER, 'We’re going to build the new platform a bit higher up. Leave her a gap to come and go as she likes.');
  if (w.has('sela-home')) {
    await d.look({ x: 7, y: 5 }, 0.76, { acting: { stationPrint: 'selas-mill' } });
    await d.say(MILLER, 'Here’s Sela’s plan for the new mill. See the boat tied to the chimney? I laughed. Then I ordered one.');
  } else if (w.has('coat-mark')) await d.say({ ...MILLER, acting: 'lend-car' }, 'We’ll go up to the clock first. If she’s picked her coat up I’ll know to come back here and look for her.');
  else if (w.has('coat-aboard')) await d.say({ ...MILLER, acting: 'lend-car' }, 'If my niece doesn’t turn up, you can leave the coat with the porter. Tell them to feel inside the collar for her name.');
  const load = markedLoad(w.tale);
  if (load) {
    await d.look({ x: 7, y: 5 }, 0.76, { acting: { hillMap: load } });
    await d.say(null, 'Pella unfolds your map on the platform. She knows the way as far as the clock. You take her the rest of the way with one finger.');
    await d.say(MILLER, directions[load]);
    w.flag('map-aboard');
    w.did('Pella took your map of Low Fell on the first train back.');
  }
  if (pupil) {
    await d.look({ x: 11.6, y: 3.55 }, 0.76);
    await d.say(pupil, w.has('pupil-mother') ? 'I’ve been practising what to say when we get there. I’m going to try “Everybody out.”'
      : w.has('pupil-print') ? 'They’ve given me a copy of the agreement. Handwritten. I’ve been asked to leave it that way.'
      : 'Carol’s going to meet me at the other end. She says she wants to be there when I try to park it.');
  } else if (w.has('pupil-student')) {
    await d.say(FLOWERS, 'Car One’s yours. I’ve got a pupil for you. She’ll take us back if you take us out.');
  }
  await d.scene('runout', 'night', 'none');
  await d.showObject('adult-board', true, false);
  await d.showObject('last-brake', true, false);
  await d.showObject(`car-${car}`, true, false);
  await d.showObject('board-relief', true);
  await d.look({ x: 19, y: 2.2 }, 1.09);
  await d.cue('all-clear');
  await d.showObject('school-run', true);
  if (w.has('pupil-student')) {
    w.flag('drove-one');
    await d.say(null, 'You take the work party out. Your pupil brings you back. She misses the line by an inch. You move your toe and she’s right on it.');
  } else await d.say(null, 'Thirty cars go past. You watch every window. Grown-ups all the way down.');
  w.flag('relief-shift');
  w.did(w.has('drove-one') ? 'You took your shift on Car One and taught the next driver.' : 'The volunteers took their first trip without the children.');
}

function discharged(w: World, end: End) {
  return end === 'forward' || end === 'exchange' || (end === 'relieved' && w.full);
}

async function coat(d: Director, w: World, end: End) {
  if (w.has('sela-home') || !w.has('selas-coat')) return;
  const mark = w.has('coat-mark');
  if (discharged(w, end)) {
    await d.crowd([here(HOME_SELA, 'sela', 12, 4, 10, 6)]);
    await d.look({ x: 12, y: 4 }, 0.67);
    await d.say(null, mark ? 'At the clock in Low Fell, an empty peg. By the time the work party gets there, a girl in a dry coat is on her way to First Station.'
      : 'On the way out of the yard, a girl with a satchel stops you. She knows the green stitches in the collar.');
    await d.say(HOME_SELA, mark ? 'I found your note. Took me all day to get here. Is my aunt still trying to turn that wheel on her own?'
      : 'That’s my coat! She put my name in it the day I went to school. Has she still got the other half of the thread round her finger?');
    w.flag('sela-found');
    w.did('Sela found the school train. A message went up to the mill.');
  } else if (end === 'seated' || end === 'relieved' || end === 'open') {
    await d.say(null, mark ? 'In the last car a girl is reading from a green walking guide. You get a message to her. Your aunt’s safe. Your coat’s on the clock.'
      : 'A row of hands carries a dry coat to the back of the last car. A girl puts it on without taking off her satchel.');
    w.flag('sela-reached');
  } else {
    await d.say(null, mark ? 'Every party going up to the mill has a standing order to look for a coat on a clock. Pella mends the lining in the spring.'
      : 'Em hangs the coat on a peg by the door. A little card goes up beside it. SELA OF LOW FELL. ASK AT ANY HOUR.');
    w.flag('sela-waiting');
  }
}

/** The first time you saw it, the clerk had to tell you what it was. */
const keepsake: Record<End, string> = {
  open: 'You fit your wrist to the dent in the rubber. Turn it over. Three thumbprints, close together. You had help.',
  dark: 'The battery is still warm. You tuck it under your arm, just as the man on the dark train did.',
  exchange: 'A thread of yellow wool slips out of the seat cloth. You wind it round one finger. It keeps coming.',
  relieved: 'Your pencil. You put the end between your teeth. They settle straight into the little dents.',
  nonstop: 'Eighteen names inside the paper cup. You read them aloud. For once the train is quiet enough to hear your own voice.',
  seated: 'The little spout fits the flask perfectly. This time the train takes the bend and you don’t spill a drop.',
  terminus: 'The tuning peg rolls against your thumb. You can still feel where the string dug in.',
  dean: 'Vell’s crossed out “Absent” and written “Home”. Beside one name, just “last door”. You know the house.',
  forward: 'On the back of the photograph, a little drawing of each face. Under yours, a line left blank. You know what goes there.',
};

async function luggage(d: Director, w: World, end: End) {
  if (w.has('kept-trace')) {
    const cut = { acting: { trainKeepsake: end } };
    if (end === 'seated') await d.look({ x: 4.8, y: 3.65 }, 0.64, cut);
    else if (end === 'nonstop') await d.look({ x: 5.4, y: 3.7 }, 0.88, cut);
    else await d.look({ x: 9.2, y: 4.1 }, 0.96, cut);
    await d.say(null, 'You turn out your pocket. ' + keepsake[end]);
  } else if (w.has('post-help')) await d.say(null, 'A reply to your call for help has caught in the door. Thirty signatures. ' + (w.has('drove-one') ? 'One of them is yours.' : 'May Flowers has drawn a little hat by hers.'));
  else if (w.has('post-here')) await d.say(null, end === 'exchange'
    ? 'The envelope comes back. Someone at Claims has written “I delivered it myself.” There’s no reply inside.'
    : 'Someone has sent your envelope back. Under “I got here. Did you?” there’s a small square of paper. A rubbing of a doormat. WELCOME.');
  else if (w.has('post-sorry')) await d.say(null, 'Your envelope has come back with its little crescent cut out. Someone has opened it very carefully and folded it shut again.');
}

const man: Required<Speaker> = {
  name: 'The man with the flask', look: { ...TRAVELLER, hair: '#e4b381', cloth: '#367b6d', features: ['glow', 'beard'] },
};

async function train(d: Director, w: World, end: End) {
  await d.scene('carriage', 'night', 'solo');
  if (end === 'nonstop') {
    await d.showObject('take-seat', true);
    await d.look({ x: 5.4, y: 3.7 }, 0.88);
    await d.say(null, 'You’re back in your seat. The print of your head is still in the cushion. You can see from one end of the car to the other. Everyone got home.');
    return;
  }
  const passengers: Bystander[] = [
    here(man, 'rider-flask', 4, 4, 5, 4),
    here({ name: 'A passenger', look: { ...TRAVELLER, cloth: '#d58b46', features: ['glow', 'braids'] } }, 'rider-1', 8, 5, 5, 4),
    here({ name: 'A passenger', look: { ...TRAVELLER, cloth: '#4a6b93', features: ['glow', 'cap'] } }, 'rider-2', 3, 7, 4, 4),
  ];
  if (w.has('selas-coat') && !w.has('sela-home')) passengers.push(here(HOME_SELA, 'sela', 7, 4, 6, 4));
  await d.crowd(passengers);
  await d.showObject('take-seat', true);
  await d.showObject('ten-minutes', true);
  await d.look({ x: 4.8, y: 3.65 }, 0.64);
  await d.say(man, 'There you are. You’ve been gone nearly a minute. How’s the world?');
  await d.say(null, w.has('kept-trace')
    ? 'He passes you the flask. The tea’s still hot. “You haven’t seen the lid, have you?”'
    : 'He passes you the lid of his flask. You pour the tea you were pouring when the telephone rang. You don’t spill a drop.');
}

async function station(d: Director, w: World, end: End) {
  await d.scene('metro', 'night', 'none');
  await platform(d, w);
  const agent = w.dead('denise') ? JOAN : DENISE;
  const hand = sleeve(w);
  const far = end === 'terminus' && !hand;
  const you = { name: w.you.name, look: w.you.look };
  const company: Bystander[] = [here(you, 'you', 9, 4, 10, 5)];
  if (!far) company.push(here(agent, 'clerk', 10, 5, 9, 4));
  if (end === 'dean') company.push(here({ ...VELL, name: 'Osric Vell', look: { ...VELL.look, features: ['cap', 'glasses'] } }, 'dean', 8, 5, 9, 4));
  if (end === 'terminus' && hand && w.ours(hand)) company.push(here(as(hand), 'caught', 8, 4, 9, 4));
  if (end === 'relieved') company[0] = here({ name: w.you.name, look: { ...w.you.look, features: [...w.you.look.features, 'cap'] } }, 'you', 9, 4, 10, 5);
  await d.crowd(company);
  await d.look({ x: 9.2, y: 4.1 }, 0.96);
  if (end === 'terminus') {
    await d.say(null, hand ? 'Two empty rails. You can still feel the tug on your sleeve where ' + firstName(hand) + ' caught you as the last note died away.'
      : 'You’re back on the far side of the last note. You can see the station. Nobody in the station can see you. The pay phone is still warm.');
  } else if (end === 'dark') {
    await d.say(null, 'Farragut North. The rails are cold. Forty-one thousand people are still in the dark between two stops.');
    await d.say(agent, 'I brought a torch. Give me a hand with the gate. You can get right down to the window from here.');
  } else if (end === 'forward') {
    await d.say(agent, 'I know who you are. You’re the one I rang about the little girl. Did you ever find her house?');
    await d.say(null, 'It’s the first time anyone here has recognized you since the nine hundred signed the tag on your coat.');
  } else if (end === 'exchange') {
    const love = MATES.find(m => w.has('exchanged-' + m));
    await d.say(null, 'The train goes by. For a few awful seconds you’re searching every window for ' + (love ? firstName(love) : 'the person who took your seat') + '.');
    await d.showObject('train-cars', false);
    await d.say(agent, 'The bench is free. I’ll be at the desk if you need me.');
  } else if (end === 'open') {
    await d.showObject('crowded-windows', true);
    await d.say(agent, 'Let me see your wrist. No, the other one. You really ought to leave that to somebody else tonight.');
  } else if (end === 'relieved') {
    if (!w.full) await d.showObject('crowded-windows', true);
    await d.say(null, 'The cap slips over one eye. The second hand on your watch moves. Four seconds gone. All the time you spent on the other side of the glass fits between two ticks.');
    await d.say(agent, w.full ? 'All clear, driver. Nobody on. Nobody waiting.' : 'Still on for nine years? I brought a fresh timetable.');
  } else if (end === 'dean') {
    await d.look({ x: 8.5, y: 4.5 }, 0.68, { acting: { stationPrint: { lecturer: w.you.name } } });
    await d.say(null, 'Another pressed ivy leaf from Vell. This time it comes with an invitation. You’re looking for your seat when you see who’s giving the lecture.');
  }
}

async function window(d: Director, w: World) {
  const at = { x: 8, y: 4 }, picture = windowSign(w.tale);
  if (w.has('send-sign')) {
    await d.look(at, 0.61, { acting: { homeGlass: w.has('em-signed') ? 'ink' : 'clock', mark: picture?.mark } });
    await d.say(null, 'You remember your promise. Against the nearest pane of glass you breathe a little circle of mist and write HOME, backwards.',
      (w.has('em-signed') ? 'An E appears under it. The right way round on the very first try. Then a little m.'
        : 'A hand wipes out the O. A fingertip puts a little round window in its place.') + (picture ? ' Above the H, ' + picture.name + '.' : ''));
  } else {
    await d.say(null, 'A year later a piece of paper finds its way into your pocket, sticky along one edge.');
    const early = MATES.find(m => w.has('early-' + m));
    const signed = early ? firstName(early) : 'Em';
    const gift = supperGift(w.tale);
    const message = early ? 'I’m an hour early. I think everybody is. Meet me at the edge of the light.'
      : (gift && supperNews(gift)) ?? 'Save this bit. It’s the corner of the cake with the E on it.';
    await d.look(at, 0.61, { acting: { cakeNote: message, signed, mark: picture?.mark } });
    await d.say(null, '“' + message + '” — ' + signed + (picture ? '. In the corner, ' + picture.name + '.' : ''));
  }
}

export const HOME_SERVICE: Chapter = {
  id: 'home-service', title: 'The Way Back', place: FOURTH_ACT,
  lead: w => w.has('relief-shift') ? 'Follow the glass back to the eight forty-seven.' : 'Say goodbye to Em. See the school train off.',
  async play(d, w) {
    const end = isEnding(w.tale.ending) ? w.tale.ending : 'open';
    await lastCall(d, w);
    await oneShift(d, w);
    const stillAboard = end === 'seated' || end === 'open' || (end === 'relieved' && !w.full);
    if (!stillAboard) await coat(d, w, end);
    await d.say(null, 'The way back is through the same pane of glass. You stop to check both sides of the door. Nothing caught in it this time.');
    if (end === 'seated' || end === 'nonstop') await train(d, w, end);
    else await station(d, w, end);
    if (stillAboard) await coat(d, w, end);
    await luggage(d, w, end);
    const { question, ways } = LAST_STOPS[end];
    const answer = await d.choose(null, question, ways.map(({ id, text }) => ({ id, text })));
    const word = ways.find(c => c.id === answer.id)!;
    w.flag('last-word-' + word.id);
    await d.say(null, word.answer);
    w.did(word.title + '. ' + word.answer);
    await window(d, w);
    await anHour(d, w);
  },
};
