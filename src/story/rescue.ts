import type { Cast } from '../rules/monster';
import type { Bystander, Chapter, Director } from './director';
import { atStove, SANJAY } from './high-road';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, SYLVIE, here } from './number-six';
import { ADA } from './other-side';
import { as, only, TRAVELLER, WORKER } from './people';
import { MAY } from './exchange';
import type { World } from './world';

export const FLOWERS = { ...MAY, name: 'May Flowers' };

async function onEighth(d: Director, w: World) {
  await d.scene('plover', 'night', { marks: [{ x: 10, y: 3 }, { x: 11, y: 3 }, { x: 9, y: 4 }, { x: 8, y: 3 }] });
  const family = [
    here(SYLVIE, 'sylvie', 10, 1, 11, 1),
    { ...here(ADA, 'ada', 11, 1, 10, 1), offset: { x: -0.22, y: -0.12 } },
    here(ALBA, 'alba', 9, 3, 10, 1),
  ];
  await d.crowd(family);
  await d.look({ x: 10.35, y: 0.94 }, 0.66);
  await d.say(null, 'The families on Plover Street leave in order of house number. When the fifth door closes, Ada still hasn’t got her second shoe on.');
  const step = { x: 10.54, y: 0.55 };
  await d.look(step, 0.48, { line: 1, at: step, wide: 0.48 });
  await d.say({ ...ADA, to: SYLVIE }, 'What if Anchovy comes back and we’re not here to let him in?');
  await d.look(step, 0.48, { line: 1, at: step, wide: 0.48 });
  await d.say({ ...SYLVIE, to: ADA }, 'He’s right there on the step, sweetheart. Look. He’s waiting for you.');
  await d.look({ x: 10, y: 1 }, 0.77);
  const take = await d.choose(SYLVIE, 'There’s room on the bus for one more thing.', [
    { id: 'plank', text: 'Save the green floorboards.', why: w.has('green-floor') ? 'Sylvie laid them before Ada was born' : 'A piece of their kitchen' },
    { id: 'door', text: 'Take the blue door off its hinges.' },
    ...only(w.has('measured'), { id: 'strip', text: 'Keep the strip with Ada’s height marks.' }),
  ]);
  w.flag('salvage-' + take.id);
  await d.look({ x: 8.34, y: 1.73 }, 0.46);
  await d.say(null, take.id === 'plank' ? 'You pry up the first board. The rest follow it out into the street, one after another.'
    : take.id === 'door' ? 'Three neighbors lift the door onto the bus. Ada opens it and goes through to her seat.'
    : 'Each pencil mark makes the journey. Even the one for Anchovy.');
  await d.say(ALBA, 'Thirty signatures. Street’s clear. Bring them up.');
  await d.scene('laundry', 'night', { marks: [{ x: 11, y: 4 }, { x: 9, y: 3 }, { x: 9, y: 2 }, { x: 10, y: 3 }] });
  await d.crowd([
    here(ALBA, 'alba', 10, 2, 7, 0), here(SYLVIE, 'sylvie', 13, 2, 12, 3),
    { ...here(ADA, 'ada', 12, 2, 12, 1), offset: { x: -0.36, y: 0.22 } },
  ]);
  await d.showObject(take.id === 'plank' ? 'salvage-plank' : take.id === 'strip' ? 'salvage-strip' : 'salvage-door', true);
  if (w.has('suds-spared') || w.has('suds-open') || w.has('matched-pair') || w.has('dry-flats')) {
    await d.showObject(w.has('suds-spared') && !w.has('red-returned') ? 'white-return' : 'red-return', true);
    if (w.has('matched-pair')) await d.showObject('found-socks', true, false);
  }
  await d.showObject('washer-quiet', true, false);
  await d.look({ x: 2.07, y: -1.89 }, 0.45);
  await d.showObject('eighth-train', true);
  await d.say(null, 'The windows of the laundry fill with faces. A train stands where the houses stood. Someone waves through two panes of glass.');
  await d.look({ x: 10, y: 2 }, 0.49);
  await d.say(ALBA, 'All twelve cars. They’re getting out at both ends.');
  await d.look({ x: 11.87, y: 1.49 }, 0.34);
  await d.say(null, take.id === 'plank' ? 'Of all the green boards they brought from the kitchen, Anchovy picks the one that squeaks. He always did.'
    : take.id === 'door' ? 'Ada props the door against the luggage. Anchovy goes all the way round to come in through the flap.'
    : 'Ada leans the strip against a suitcase. With the stub of a pencil she writes a date next to the lowest mark. Anchovy’s first night on Eighth.');
  if (w.has('matched-pair') || w.has('suds-spared')) {
    await d.look({ x: 14.37, y: 0.04 }, 0.46);
    await d.say(null, w.has('matched-pair') ? 'The two little socks on Big Red have been joined by a third. It’s still got a price tag on it.'
      : 'The machine you spared has come back with another extension cord. A woman on the fourth floor has plugged her reading lamp into it.');
  }
  if (w.has('dry-flats')) {
    await d.look({ x: 10, y: 2 }, 0.53);
    const water = await d.choose(ALBA, 'The main’s off. The clinic has one tank left.', [
      ...only(w.has('blue-air'), { id: 'fin', text: 'Ask Fin to patch the main.' }),
      ...only(w.tale.silver >= 16, { id: 'pipes', text: 'Buy a new pipe for 16 silver.' }),
      { id: 'canal', text: 'Pump water at four o’clock.' },
    ]);
    if (water.id === 'canal') {
      w.flag('water-shift');
      await d.say(ALBA, 'The pump’s by the canal. I’ll knock at a quarter to four. You can swear at me through the door. Most people do.');
    } else {
      if (water.id === 'pipes') w.earn(-16);
      w.flag('water-fixed');
      await d.say(null, (water.id === 'pipes' ? 'Alba tightens the last joint.' : 'A diver taps twice on the pipe.') +
        ' The clinic tap coughs up a button, then a steady stream of water. Somebody on the third floor starts to applaud.');
    }
  } else {
    await d.look({ x: 12, y: 2 }, 0.4);
    await d.say({ ...ADA, to: SYLVIE }, 'It’s very noisy here. I like it. You can hear everybody having a bath.');
  }
  w.flag('moved-street');
  w.did('The Bells live on Eighth now. All twelve cars made it to the surface.');
}

const crossingGuards: Cast[] = [
  { id: 'archer-sentry', name: 'Roof Tax Collector', feats: ['brake-shot'], easeBy: [1, 0], at: { x: 16, y: 6 } },
  { id: 'orc-scrapper', name: 'Railbreaker', holding: { main: 'pipe-wrench' }, at: { x: 15, y: 8 } },
];

async function overTheBeam(d: Director, crew: Bystander[], last: boolean) {
  const walkers = last ? [FLOWERS] : [
    { name: 'A florist', look: { ...TRAVELLER, cloth: '#81c452', hair: '#ae5846' } },
    { name: 'A passenger', look: { ...WORKER, cloth: '#344c8d' } },
    { name: 'A nurse', look: { ...TRAVELLER, hair: '#221c1c', cloth: '#cc4539' } },
  ];
  await d.crowd([...crew, ...walkers.map((rider, i) => ({
    ...here(rider, 'walker-' + (i + 1), 13 + i, 12, 6, 12), lift: 0.13, holding: last ? { off: 'lit-phone' } : { main: 'lit-phone' },
  }))]);
  await d.look({ x: last ? 8 : 11, y: 12.05 }, last ? 0.4 : 0.51);
  await d.showObject(last ? 'roof-last' : 'roof-walkers', true);
  await d.say(null, last ? 'The last walker steps off the beam. May Flowers keeps the end of the plank lit for a few seconds longer, just in case.'
    : 'A florist stops halfway. The man behind him waits. One light, then another. He counts the planks out loud and starts again.');
}

async function callTheKitchen(d: Director, w: World, crew: Bystander[]) {
  const cooks = [
    { ...here(SANJAY, 'sanjay', 18, 7, 14, 7), holding: { main: 'frying-pan' } },
    { ...here({ name: 'The soup cook', look: { ...WORKER, cloth: '#2d8284', features: ['kettle-apron', 'braids'] } }, 'soup', 19, 6, 14, 6), holding: { main: 'ladle' } },
    { ...here({ name: 'The butcher', look: { ...TRAVELLER, cloth: '#d39335', features: ['kettle-apron'] } }, 'chop', 20, 8, 14, 8), holding: { main: 'cleaver' } },
  ];
  await d.crowd([...crew, ...cooks]);
  await d.showObject('stove-empty', true);
  await d.look({ x: 16.24, y: 7.02 }, 0.52);
  await d.showObject('roof-cooks', true);
  await d.say(null, 'A line of people in white aprons comes running over the roof with ladles, cleavers, and one enormous frying pan. The collectors scatter.');
  await d.say(SANJAY, w.has('lunch-hot') ? 'Three bells. I knew you’d be trouble.' : w.has('lunch-mild') ? 'The mild one gets to carry my pan. Where’s the fourth brake?' : 'Which one of these have I got to push?');
  await d.say(KAVI, 'The green one, your side. Put the pan down. You’ll want both hands.');
  w.flag('market-crew');
}

async function above(d: Director, w: World) {
  await d.scene('roofs', 'night', { marks: [{ x: 6, y: 7 }, { x: 7, y: 8 }, { x: 6, y: 6 }, { x: 6, y: 8 }] });
  const crew = [here(KAVI, 'kavi', 7, 7, 8, 7), here(SYLVIE, 'sylvie', 9, 9, 8, 9),
    here({ name: 'An apprentice', look: { ...WORKER, cloth: '#e4ad4a', features: ['hard-hat'] } }, 'apprentice', 14, 7, 13, 7)];
  let staff: Bystander[] = [...crew, atStove];
  await d.crowd(staff);
  if (w.has('green-bench-gone')) await d.showObject('roof-bench', true);
  if (w.has('light-rail')) await d.showObject('plank-walk', true);
  await d.look({ x: 9, y: 7 }, 1.03);
  await d.say(null, 'The test trolley’s back in the middle, holding the two beams steady. Kavi has his eyes shut. The rail under his boots is singing.');
  await d.say(KAVI, w.has('light-rail') ? 'First group’s on the beam. See the little white lights? They’re using their phones.'
    : 'Four brakes. Three people to work them. I knew I’d forgotten something.');
  if (w.has('light-rail')) {
    await overTheBeam(d, staff, false);
    await d.crowd(staff);
  }
  await d.meet(crossingGuards);
  await d.say(SYLVIE, 'Toll collectors on the east roof. They’ll take the front wheels off for the steel if we let them.');
  await d.look({ x: 15.92, y: 7.04 }, 0.77);
  await d.say(null, 'One collector is counting the wheels. The other has brought a wrench.');
  const hold = await d.choose(KAVI, 'I can’t leave this handle. Help me out here.', [
    ...only(w.has('brake-crew'), { id: 'paint', text: 'Show Kavi the paint. “Give me the fourth brake.”', why: 'You qualified on the trolley' }),
    ...only(w.has('far-phone'), { id: 'brother', text: 'Call your brother. Get everyone in the market up here.' }),
    ...only(w.has('shift-laundry'), { id: 'flat', text: 'Offer the collectors work guarding the new flats.' }),
    { id: 'union', text: 'Promise them a share of the fares.', check: { skill: 'diplomacy', dc: 22 } },
    { id: 'shield', text: 'I’ll keep them off you.', why: 'Protect Kavi for four rounds' },
    ...only(w.tale.silver >= 14, { id: 'toll', text: 'Pay for everyone to cross.', why: '14 silver' }),
  ]);
  await d.meet([]);
  if (hold.id === 'shield' || hold.passed === false) {
    if (hold.passed === false) await d.say(SYLVIE, 'We’re the Free Platforms. They’ve just worked out what that means.');
    await d.look({ x: 7.5, y: 7.5 }, 0.38);
    await d.say(KAVI, 'That archer’s aiming at my hands. If I catch an arrow, stand next to me and tip a healing potion down my throat.');
    await d.say(KAVI, (w.party().length === 1 ? 'There goes the one with the wrench. ' : '') +
      'There’s a slow way to set all four from here. One turn of the crank for each. Keep low behind the green handles.');
    await d.crowd([]);
    const cast: Cast[] = [
      { id: 'ruffian-foe', ...KAVI, guest: true, hpByParty: [40, 36, 34, 30], duty: 'Holding the west brake. Keep Kavi alive through round four.', at: { x: 7, y: 7 } },
      ...crossingGuards,
      { id: 'imp', name: 'The Small Print', round: 2 }, { id: 'archer-sentry', name: 'Roof Tax Collector', round: 3 },
    ];
    await d.meet(cast);
    w.afterFight(await d.fight(cast, { kind: 'hold', rounds: 4, guard: 'foe-0' }));
    await d.showObject('roof-clear', true);
    await d.crowd(staff);
    w.flag('guarded-kavi');
  } else if (hold.id === 'paint') {
    await d.regroup([{ x: 12, y: 9 }, { x: 11, y: 9 }, { x: 10, y: 9 }, { x: 12, y: 8 }]);
    await d.showObject('fourth-brake', true);
    const drive = { x: 12.63, y: 9.35 };
    await d.look(drive, 0.32, { line: 1, at: drive, wide: 0.32 });
    await d.say(KAVI, 'Wait till you feel the weight through the handle. Now!');
    await d.look({ x: 13.01, y: 9.08 }, 0.54);
    await d.showObject('roof-brakes', true);
    await d.say(null, 'Four brakes bite at once. A shower of orange sparks sends the collectors running. You’ve got a second green stripe across your palm.');
    w.flag('four-brakes');
  } else if (hold.id === 'brother') {
    await callTheKitchen(d, w, crew);
    staff = [...crew, here(SANJAY, 'sanjay', 14, 9, 13, 9)];
    await d.crowd(staff);
  } else if (hold.id === 'toll') {
    w.earn(-14);
    await d.say(null, 'You get fourteen receipts. Kavi spikes them on the handle and lets the wind take them.');
  } else {
    w.flag('toll-jobs');
    await d.say(null, 'Someone on the other side raises a thumb. Then an entire crew sets down its tools and comes over to help.');
  }
  if (hold.id !== 'paint') await d.showObject('roof-brakes', true);
  await d.look({ x: 11, y: 4.2 }, 0.86);
  await d.showObject('roof-passengers', true);
  await d.say(null, 'A child in the first car presses both hands up against the glass. A moment later, another. Hundreds of little hands. The whole train goes by like that.');
  await d.showObject('roof-passengers', false);
  if (w.has('light-rail')) {
    await overTheBeam(d, staff, true);
    w.flag('walkers-across');
    await d.crowd(staff);
    await d.say(SYLVIE, 'That’s everybody. You can ease off now, Kav.');
  }
  await d.look({ x: 8.5, y: 8 }, 0.91);
  await d.say(KAVI, 'Give me a minute. I think I’m going to look down.');
  w.did('The train crossed above the street. Every brake held.');
}

export function passengers(): Bystander[] {
  return [
    here({ name: 'A passenger in two coats', look: { ...WORKER, cloth: '#435c76', hair: '#d6c3a1', features: ['beard', 'glasses'] } }, 'rider-1', 7, 8, 6, 8),
    here({ name: 'A girl from the train', look: { ...TRAVELLER, scale: 0.69, cloth: '#ffcb55', features: ['braids', 'red-sneakers'] } }, 'rider-2', 13, 8, 14, 8),
    here({ name: 'A father', look: { ...WORKER, skin: '#74392e', cloth: '#558e73', features: ['beard'] } }, 'rider-3', 14, 8, 13, 8),
    here({ name: 'A passenger in green', look: { ...TRAVELLER, skin: '#bd7856', cloth: '#277a73', features: ['cap'] } }, 'rider-4', 8, 8, 8, 10),
    here({ name: 'An auction clerk', look: { ...WORKER, hair: '#c4875b', cloth: '#be5f37', features: ['pockets'] } }, 'rider-5', 16, 8, 17, 7),
    here({ name: 'A passenger at the apple stall', look: { ...WORKER, hair: '#aca792', features: ['cap', 'glasses'] } }, 'rider-6', 8, 2, 9, 1),
    here({ name: 'A passenger in yellow', look: { ...TRAVELLER, cloth: '#c99832', features: ['braids'] } }, 'rider-7', 10, 2, 10, 1),
    here({ name: 'A boy counting apples', look: { ...TRAVELLER, scale: 0.73, cloth: '#614485', features: ['red-sneakers'] } }, 'rider-8', 11, 2, 10, 2),
    here({ name: 'A streetcar driver', look: { ...WORKER, cloth: '#744d74', features: ['mail-cap'] } }, 'rider-9', 13, 3, 13, 2),
  ];
}

async function lostProperty(d: Director, w: World) {
  await d.scene('market', 'night', { marks: [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 6, y: 9 }, { x: 5, y: 9 }] });
  await d.crowd([{ ...here(LUZ, 'luz', 9, 8, 10, 8), offset: { x: -0.03, y: 0.42 },
    ...(w.has('live-witness') && { holding: { main: 'lit-phone' } }) },
    { ...here(SYLVIE, 'sylvie', 11, 8, 10, 8), offset: { x: 0.26, y: 0.52 } }, ...passengers(),
    here(FLOWERS, 'may', 10, 8, 9, 8)]);
  await d.look({ x: 10.1, y: 6.55 }, 0.99);
  await d.showObject('market-lift', true);
  await d.showObject('schoolbag-may', true);
  await d.say(null, 'The pavement lifts. Eight cars empty onto the cobbles. The first people off the train are already buying apples.');
  await d.look({ x: 10.1, y: 7.72 }, 0.55);
  await d.say(FLOWERS, 'I thought you’d be taller. Over the phone you sounded tall.');
  await d.say(LUZ, 'Four cars still below. Nobody’s hurt. May, you’re squeezing my arm.');
  await d.say(FLOWERS, 'I reached for my red case as the doors shut. Look what came out instead.');
  const bag = await d.choose(FLOWERS, 'A little blue school bag. What do I do with it?', [
    ...only(w.has('live-witness'), { id: 'roll', text: 'Ask over the open line. The whole train can hear us.' }),
    ...only(w.has('measured'), { id: 'chalk', text: 'Compare the pencil marks on the handle to Ada’s.', why: 'A familiar hand' }),
    { id: 'search', text: 'Read the initials. Find the owner in the crowd.', check: { skill: 'society', dc: 21 } },
    { id: 'list', text: 'Leave it with Luz. There’s time to get this right.' },
  ]);
  if (bag.id === 'list' || bag.passed === false) {
    if (bag.passed === false) await d.say(null, 'You get three people with the right initials, all of whom insist they’ve never been to school.');
    await d.showObject('schoolbag-luz', true);
    w.flag('bag-waiting');
    await d.say({ ...LUZ, acting: 'bag-luz' }, 'I’ll take the first watch. That way if somebody comes back for it I can tell them what happened to the rest.');
  } else {
    if (bag.id === 'chalk') {
      await d.showObject('schoolbag-sylvie', true);
      await d.look({ x: 10.1, y: 7.72 }, 0.55, { acting: 'matching-fives' });
    }
    await d.say(null, bag.id === 'roll' ? '“S. B.,” Luz calls into the phone. The initials come back from eight cars. A hand goes up right beside you.'
      : bag.id === 'chalk' ? 'The same backward five as the one beside Ada’s height mark. Sylvie runs a finger over the pencil grooves.'
      : 'You get as far as “S. B.” and someone in the front row says, “Can I see that?”');
    if (bag.id !== 'chalk') await d.showObject('schoolbag-sylvie', true);
    w.flag('bag-home');
    await d.say({ ...SYLVIE, acting: 'bag-sylvie' }, bag.id === 'chalk' ? 'I gave Ada such a hard time about her fives. Look at mine. This is my school bag.'
      : 'It’s got my name on it. In my handwriting. This is my school bag.');
    await d.look({ x: 10.1, y: 7.72 }, 0.55, { acting: 'bag-contents' });
    await d.say(null, 'Inside, a pot of glue, a biscuit wrapped in wax paper, a little locked tin and a permission slip for a school trip to First Station. The date is tomorrow.');
  }
  await d.say(FLOWERS, 'Promise me the ones on your list won’t have to wait another sixty years.');
  w.did('Eight passenger cars reached the market. Four carriages of lost property remain below.');
}

async function stopped(d: Director, w: World) {
  await d.scene('plover', 'night', { marks: [{ x: 9, y: 3 }, { x: 8, y: 3 }, { x: 10, y: 3 }, { x: 7, y: 3 }] });
  await d.crowd([here(ALBA, 'alba', 8, 2, 9, 2), here(SYLVIE, 'sylvie', 10, 2, 9, 2)]);
  await d.showObject('street-ready', true);
  await d.look({ x: 9.5, y: 1.05 }, 0.85);
  await d.say(ALBA, 'Mind your feet. This whole stretch of pavement is the top of a lift.');
  await d.showObject('street-stop', true);
  await d.say(null, 'Every light on Plover Street goes out. Under your feet, something skids for nearly a minute.');
  await d.say(ALBA, 'It’s stopped. The roof of Car Three is four feet below that hatch.');
  await d.look({ x: 9, y: 2.31 }, 0.54);
  await d.cue('knock');
  await d.showObject('street-tap', true);
  await d.say(SYLVIE, 'They’re tapping out the seats. Listen. One side of the aisle, then the other. My dad taught me that.');
  const listen = await d.choose(null, 'Four taps. Four more. Every so often, a gap long enough for two.', [
    { id: 'answer', text: 'Tap once for each person here. Let them know we’re coming.' },
    ...only(w.has('bunks-ready'), { id: 'measure-taps', text: 'Mark the gaps on Linnet’s ruler.', why: 'Find out which seats are empty' }),
    ...only(w.along('ilyrene'), { id: 'count', text: 'Ilyrene, can you work out who’s missing?' }),
    { id: 'cut', text: 'Pry up the hatch. Let some air down there.' },
  ]);
  if (listen.id === 'measure-taps') {
    await d.look({ x: 9, y: 2.31 }, 0.54, { acting: { nightRegister: 'taps', borrowed: w.has('linnet') } });
    await d.say(null, 'One finger along the ruler for each tap. Two fingers for the silence. Twelve times, at exactly the same interval.');
    await d.say(SYLVIE, 'A seat at each end of every car. Those are the driving cabs. Who’s driving the train?');
    w.flag('measured-taps');
    w.flag('empty-cabs');
  } else if (listen.id === 'count') {
    await d.look({ x: 8.8, y: 2.6 }, 0.74);
    await d.say(as('ilyrene'), 'Two seats missing per car. A driver’s seat at each end. Twelve cars and every cab is empty. Who’s driving this thing?');
    w.regard('ilyrene', 1);
    w.flag('empty-cabs');
  } else if (listen.id === 'cut') {
    await d.look({ x: 9, y: 2.1 }, 0.31);
    await d.showObject('street-air', true);
    await d.say(null, 'Hot air pours out. A hand comes up through the hatch. A wedding ring, worn flat on one side. A set of keys slips into your hand.');
    w.flag('cold-air');
  } else {
    await d.cue('knock');
    await d.showObject('street-answer', true);
    await d.say(null, 'When you run out of people you keep tapping. When your knuckles hurt Sylvie takes over.');
    w.flag('tapping-back');
  }
  await d.look({ x: 9.35, y: 2.38 }, 0.74);
  w.did('Car Three is four feet under Plover Street. ' + (listen.id === 'count' ? 'Ilyrene counted twenty-four empty cabs.'
    : listen.id === 'measure-taps' ? 'You counted twenty-four empty cabs with Linnet’s ruler.'
    : listen.id === 'cut' ? 'A passenger passed you the train keys.' : 'The riders know your knock.'));
  await d.say(ALBA, 'Take the little lift down to the school depot. There’s a service tunnel from there to the train. I’ll wait at the top of the stairs.');
}

export const RESCUE: Chapter = {
  id: 'rescue', title: 'The Weight of a Train', place: CITY_ACT,
  lead: w => w.has('city-flats') ? 'Help the Bells move to Eighth.' : w.has('city-roof') ? 'Keep the brake crew safe on the high road.'
    : w.has('city-divide') ? 'Find May among the passengers.' : 'Make contact with the stopped train.',
  async play(d, w) {
    if (w.has('city-flats')) await onEighth(d, w);
    else if (w.has('city-roof')) await above(d, w);
    else if (w.has('city-divide')) await lostProperty(d, w);
    else await stopped(d, w);
    await d.say(SYLVIE, 'That bell under the market. Two rings, with a little gap for the stragglers. That’s my school bell. They’re calling the roll.');
    await d.say(SYLVIE, 'I was nine when Dad signed the slip for our trip to First Station. I came home knowing how to drive a train.');
    await d.say(SYLVIE, 'We all did. There were thirty of us in my class. Come on. I’ll take you down to the school.');
    w.flag('drivers-class');
    w.did('Sylvie’s school took thirty children to First Station. Every one of them came back a driver.');
  },
};
