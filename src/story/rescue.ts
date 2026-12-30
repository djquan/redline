import type { Cast } from '../rules/monster';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Bystander, Chapter, Director } from './director';
import { atStove, SANJAY } from './high-road';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, SYLVIE, here } from './number-six';
import { ADA } from './other-side';
import { as, only, TRAVELLER, WORKER } from './people';
import { MAY } from './exchange';
import type { World } from './world';

export const FLOWERS = { ...MAY, name: 'May Flowers' };
export const BUNDLED_MAY = { ...FLOWERS, look: { ...FLOWERS.look, features: [...FLOWERS.look.features, 'spare-coat' as const] } };

async function onEighth(d: Director, w: World) {
  await d.scene('plover', 'night', { marks: [{ x: 10, y: 3 }, { x: 11, y: 3 }, { x: 9, y: 4 }, { x: 8, y: 3 }] });
  const family = [
    here(SYLVIE, 'sylvie', 10, 1, 11, 1),
    { ...here(ADA, 'ada', 11, 1, 10, 1), offset: { x: -0.22, y: -0.12 } },
    here(ALBA, 'alba', 9, 3, 10, 1),
  ];
  await d.crowd(family);
  await d.look({ x: 10.35, y: 0.94 }, 0.66);
  await d.say(null, 'The families on Plover Street leave in order of house number. By the time the fifth door shuts, Ada has tied and untied the same shoelace six times.');
  const step = { x: 10.54, y: 0.55 };
  await d.look(step, 0.48, { acting: 'last-step' });
  await d.say({ ...ADA, to: SYLVIE }, 'When Anchovy goes out tonight, how’s he going to find us again? His step won’t be here.');
  await d.look(step, 0.48, { acting: 'cat-waits' });
  await d.say({ ...SYLVIE, to: ADA }, 'Ada, look. He’s waited ten minutes for you to tie one shoe. I think he knows who to follow.');
  await d.look({ x: 10, y: 1 }, 0.77);
  const take = await d.choose(SYLVIE, 'There’s room on the bus for one more thing.', [
    { id: 'plank', text: 'Save the green floorboards.', why: w.has('green-floor') ? 'Sylvie laid them before Ada was born' : 'A piece of their kitchen' },
    { id: 'door', text: 'Take the blue door off its hinges.' },
    ...only(w.has('measured'), { id: 'strip', text: 'Keep the strip with Ada’s height marks.' }),
  ]);
  w.flag('salvage-' + take.id);
  const movingDay = take.id === 'plank' || take.id === 'door' ? take.id : 'strip';
  await d.look({ x: 6, y: 6 }, 0.46, { acting: { movingDay } });
  await d.say(null, take.id === 'plank' ? 'Ada counts the green boards onto the bus. At seven she stops. “That’s all of our kitchen.”'
    : take.id === 'door' ? 'The blue door fits in the entrance to the bus. Ada makes the driver knock.'
    : 'Ada stands the strip on the bus step and checks the pencil marks. “You’ve grown,” she tells Anchovy.');
  await d.say(ALBA, 'Thirty signatures. Street’s clear. Bring them up.');
  await d.scene('laundry', 'night', { marks: [{ x: 11, y: 4 }, { x: 9, y: 3 }, { x: 9, y: 2 }, { x: 10, y: 3 }] });
  const tenants = [
    here(ALBA, 'alba', 10, 2, 7, 0), here(SYLVIE, 'sylvie', 13, 2, 12, 3),
    { ...here(ADA, 'ada', 12, 2, 12, 1), offset: { x: -0.36, y: 0.22 } },
  ];
  await d.crowd(tenants);
  await d.showObject(take.id === 'plank' ? 'salvage-plank' : take.id === 'strip' ? 'salvage-strip' : 'salvage-door', true);
  if (w.has('suds-spared') || w.has('suds-open') || w.has('matched-pair') || w.has('dry-flats')) {
    await d.showObject(w.has('suds-spared') && !w.has('red-returned') ? 'white-return' : 'red-return', true);
    if (w.has('matched-pair')) await d.showObject('found-socks', true, false);
  }
  await d.showObject('washer-quiet', true, false);
  await d.look({ x: 2.07, y: -1.89 }, 0.45);
  await d.showObject('eighth-train', true);
  await d.look({ x: 2.9, y: -1.9 }, 0.45, { acting: 'window-wave' });
  await d.say(null, 'The windows of the laundry fill with faces. A train stands where the houses stood. Someone in a yellow hat waves through two panes of glass.');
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
      if (water.id === 'fin') {
        await d.crowd([...tenants, here({
          name: 'A diver from the Nine Locks',
          look: { ...WORKER, skin: '#8e503a', hair: '#332923', cloth: '#16797b', accent: '#ffce43', features: ['oilskin', 'glasses'] },
        }, 'diver', 10, 10, 11, 10)]);
      }
      await d.look({ x: 10, y: 10 }, 0.49, { acting: water.id === 'fin' ? 'diver-taps' : 'alba-taps' });
      await d.say(null, (water.id === 'pipes' ? 'Alba tightens the last joint.' : 'Fin’s diver taps twice on the pipe.') +
        ' A brass button shoots out of the clinic tap. Then water. On the third floor, somebody starts to applaud.');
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
  const walkers = last ? [BUNDLED_MAY] : [
    { name: 'A florist', look: { ...TRAVELLER, cloth: '#81c452', hair: '#ae5846' } },
    { name: 'A passenger', look: { ...WORKER, cloth: '#344c8d' } },
    { name: 'A nurse', look: { ...TRAVELLER, hair: '#221c1c', cloth: '#cc4539' } },
  ];
  await d.crowd([...crew, ...walkers.map((rider, i) => ({
    ...here(rider, 'walker-' + (i + 1), 13 + i, 12, 6, 12), lift: 0.13, holding: last ? { off: 'lit-phone' } : { main: 'lit-phone' },
  }))]);
  if (last) {
    await d.look({ x: 8, y: 12.05 }, 0.4);
    await d.showObject('roof-last', true);
    await d.say(null, 'The last walker steps off the beam. May Flowers keeps the end of the plank lit for a few seconds longer, just in case.');
  } else {
    const crossing = { x: 9.68, y: 9.7 };
    await d.look(crossing, 0.88, { line: 1, at: crossing, wide: 0.88 });
    await d.showObject('roof-walkers', true);
    await d.say(KAVI, 'See the little white lights? Half the train’s walking across on that beam. They’re lighting the way with their phones.');
    await d.look({ x: 11, y: 12.05 }, 0.51);
    await d.say(null, 'A florist stops halfway. The man behind him waits. “One plank,” the florist says. “Two planks.” On three, he takes another step.');
  }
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
  await d.say(null, 'The kitchen comes running. A ladle, a cleaver and one enormous frying pan. The collectors scatter.');
  await d.say({ ...SANJAY, to: KAVI }, w.has('lunch-hot') ? 'Three bells and you get the whole kitchen. Which brake, Kav?' : w.has('lunch-mild') ? 'The mild one gets to carry my pan. Where’s the fourth brake?' : 'Which one of these have I got to push?');
  await d.say({ ...KAVI, to: SANJAY }, 'The empty one by the railing. Put the pan down, Sanjay. You’ll want both hands.');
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
  await d.look({ x: 9.63, y: 7.92 }, 0.85);
  await d.say(null, 'The test trolley holds the two beams steady. Kavi’s got both hands on the west brake. The rail under his boots is singing.');
  if (w.has('light-rail')) {
    await overTheBeam(d, staff, false);
    await d.crowd(staff);
  } else {
    await d.look({ x: 7.5, y: 7.5 }, 0.5);
    await d.say(KAVI, 'Four brakes. Three people to work them. I knew I’d forgotten something.');
  }
  await d.meet(crossingGuards.map(guard => ({ ...guard, facing: { x: 15, y: 9 } })));
  await d.look({ x: 9.5, y: 9.5 }, 0.51);
  await d.say(SYLVIE, 'Toll collectors on the east roof. They’ll strip the wheels off our trolley for scrap if we let them.');
  await d.look({ x: 15.93, y: 7.12 }, 0.4);
  await d.say(null, 'One collector is counting the wheels. The other has brought a wrench.');
  await d.look({ x: 7.5, y: 7.5 }, 0.6);
  const hold = await d.choose(KAVI, 'Can you stop them? I can’t let go.', [
    ...only(w.has('brake-crew'), { id: 'paint', text: '“Give me the fourth brake.”', why: 'Show your green stripe' }),
    ...only(w.has('far-phone'), { id: 'brother', text: 'Call Sanjay’s kitchen.' }),
    ...only(w.has('shift-laundry'), { id: 'flat', text: 'Hire them to guard the flats.' }),
    { id: 'union', text: 'Share the fares.', check: { skill: 'diplomacy', dc: 22 } },
    { id: 'shield', text: 'Fight · Guard Kavi for 4 rounds.' },
    ...only(w.tale.silver >= 14, { id: 'toll', text: 'Pay the toll for 14 silver.' }),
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
  } else {
    staff = [...staff, here({ name: 'Railbreaker', look: MONSTER_LOOKS.orc! }, 'railbreaker', 14, 9, 13, 9)];
    await d.crowd(staff);
    await d.look({ x: 13.93, y: 9.14 }, 0.41);
    if (hold.id === 'toll') {
      w.earn(-14);
      await d.say(null, 'You get a man on the fourth brake and fourteen little receipts. Kavi lets the wind take the receipts.');
    } else {
      w.flag('toll-jobs');
      await d.say(null, hold.id === 'flat' ? '“Night work?” The man with the wrench grins. “I can do nights.” He takes the empty brake.'
        : 'The collectors shake on it. One takes the fourth brake. The other starts counting passengers.');
    }
  }
  if (hold.id !== 'paint') await d.showObject('roof-brakes', true);
  await d.look({ x: 10.08, y: 3.64 }, 0.41);
  await d.showObject('roof-passengers', true);
  await d.say(null, 'A child in a yellow hat presses both hands to the glass of the first car. In the next window, another pair. The whole train goes by like that.');
  await d.showObject('roof-passengers', false);
  if (w.has('light-rail')) {
    await overTheBeam(d, staff, true);
    w.flag('walkers-across');
    await d.crowd(staff);
    await d.look({ x: 9.5, y: 9.5 }, 0.54);
    await d.say({ ...SYLVIE, acting: 'ease-off' }, 'That’s everybody. You can ease off now, Kav.');
  }
  await d.say({ ...KAVI, acting: 'look-down' }, w.has('market-crew')
    ? 'Give me a minute. I’m going to look down. First time I’ve ever seen that stove without Sanjay in front of it.'
    : w.has('high-rail') ? 'Give me a minute. I’m going to look down again. I owe my brother a wave.'
    : 'Give me a minute. I think I’m going to look down.');
  w.did('The train crossed above the street. Every brake held.');
}

export function passengers(): Bystander[] {
  return [
    here({ name: 'A passenger with silver hair', look: { ...WORKER, cloth: '#435c76', hair: '#d6c3a1', features: ['beard', 'glasses'] } }, 'rider-1', 7, 8, 6, 8),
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
  await d.scene('market', 'night', { marks: [{ x: 11, y: 10 }, { x: 10, y: 10 }, { x: 12, y: 10 }, { x: 9, y: 10 }] });
  await d.crowd([{ ...here(LUZ, 'luz', 9, 8, 10, 8), offset: { x: 0.06, y: 0.76 },
    ...(w.has('live-witness') && { holding: { main: 'lit-phone' } }) },
    { ...here(SYLVIE, 'sylvie', 11, 8, 11, 10), offset: { x: 0.41, y: 0.26 } }, ...passengers(),
    here(BUNDLED_MAY, 'may', 10, 8, 11, 10)]);
  await d.look({ x: 10.1, y: 6.55 }, 0.99);
  await d.showObject('market-lift', true);
  await d.showObject('schoolbag-may', true);
  await d.say(null, 'The pavement lifts. Eight cars empty onto the cobbles. The first people off the train are already buying apples.');
  await d.look({ x: 10.1, y: 8.18 }, 0.45);
  await d.say({ ...BUNDLED_MAY, to: LUZ, acting: 'meet-luz' }, 'You’re Luz? Over the phone I had you down for six foot two.');
  await d.say({ ...LUZ, to: BUNDLED_MAY, acting: 'meet-may' }, 'I was standing on a crate. Everybody’s out, May. Just the four luggage cars left below.');
  await d.say({ ...BUNDLED_MAY, acting: 'bag-may' }, 'I reached for my red case just as the doors shut. Look what I came away with.');
  const bag = await d.choose(null, 'A blue school bag. Whose is it?', [
    ...only(w.has('live-witness'), { id: 'roll', text: 'Ask on the open line.' }),
    ...only(w.has('measured'), { id: 'chalk', text: 'Check Ada’s height marks.' }),
    { id: 'search', text: 'Trace the initials.', check: { skill: 'society', dc: 21 } },
    { id: 'list', text: 'Leave it with Luz.' },
  ]);
  if (bag.id === 'list' || bag.passed === false) {
    if (bag.passed === false) await d.say(null, 'You get three people with the right initials, all of whom insist they’ve never been to school.');
    await d.showObject('schoolbag-luz', true);
    w.flag('bag-waiting');
    await d.say({ ...LUZ, acting: 'bag-luz' }, 'I’ll take the first watch. If they come back for the bag, I can tell them where the rest of their things went.');
  } else {
    if (bag.id === 'chalk') {
      await d.showObject('schoolbag-sylvie', true);
      await d.look({ x: 10.1, y: 7.72 }, 0.55, { acting: 'matching-fives' });
    }
    await d.say(null, bag.id === 'roll' ? '“S. B.?” Luz calls down the line. The initials travel the length of the market. The answer comes from right beside you. “That’s me.”'
      : bag.id === 'chalk' ? 'The same backward five as the one beside Ada’s height mark. Sylvie runs a finger over the pencil grooves.'
      : 'You get as far as “S. B.” and someone in the front row says, “Can I see that?”');
    if (bag.id !== 'chalk') await d.showObject('schoolbag-sylvie', true);
    w.flag('bag-home');
    await d.say({ ...SYLVIE, acting: 'bag-sylvie' }, bag.id === 'chalk' ? 'I gave Ada such a hard time about her fives. Look at mine. This is my school bag.'
      : 'That’s my S. I always leaned it the wrong way. This is my school bag.');
    await d.look({ x: 10.1, y: 7.72 }, 0.55, { acting: 'bag-contents' });
    await d.say(null, 'A pot of glue, a biscuit in wax paper and a little locked tin. Underneath, a permission slip for a school trip to First Station. The date is tomorrow.');
  }
  await d.say({ ...BUNDLED_MAY, to: LUZ, acting: 'may-list' }, w.has('cut-cars') || w.has('flowers-witness')
    ? 'Put my husband on your list, Luz. Under passengers, if you would. I can’t leave him down there another sixty years.'
    : 'Put my red case on your list, Luz. Write “keep upright.” I can’t leave it down there another sixty years.');
  w.did('Eight passenger cars reached the market. Four carriages of lost property remain below.');
}

async function stopped(d: Director, w: World) {
  await d.scene('plover', 'night', { marks: [{ x: 9, y: 3 }, { x: 8, y: 3 }, { x: 10, y: 3 }, { x: 7, y: 3 }] });
  await d.crowd([here(ALBA, 'alba', 8, 2, 9, 2), here(SYLVIE, 'sylvie', 10, 2, 9, 2)]);
  await d.showObject('street-ready', true);
  await d.look({ x: 9.5, y: 1.05 }, 0.72);
  await d.say({ ...ALBA, addressParty: true }, 'Mind your feet. This whole stretch of pavement is the top of a lift.');
  await d.showObject('street-stop', true);
  await d.say(null, 'Every light on Plover Street goes out. Under your feet, something skids for nearly a minute.');
  await d.say(ALBA, 'We’ve stopped it. Car Three’s right under that hatch. Four feet down.');
  const hatch = { x: 9, y: 1.96 };
  await d.look(hatch, 0.49);
  await d.cue('seat-taps');
  await d.showObject('street-tap', true);
  await d.look(hatch, 0.49, { line: 1, at: hatch, wide: 0.49 });
  await d.say(SYLVIE, 'They’re tapping out the seats. One side of the aisle, then the other. Dad taught me to do that in the dark.');
  const listen = await d.choose(null, 'Four taps. Four more. A gap of two.', [
    { id: 'answer', text: 'Tap back for each of us.' },
    ...only(w.has('bunks-ready'), { id: 'measure-taps', text: 'Mark gaps on Linnet’s ruler.' }),
    ...only(w.along('ilyrene'), { id: 'count', text: 'Ilyrene, who’s missing?' }),
    { id: 'cut', text: 'Lift the hatch for air.' },
  ]);
  if (listen.id === 'measure-taps') {
    await d.look({ x: 9, y: 2.31 }, 0.54, { acting: { nightRegister: 'taps', borrowed: w.has('linnet') } });
    await d.say(null, 'A finger’s width for each tap. Two for the silence. Twelve times down the ruler, the same two gaps.');
    await d.say(SYLVIE, 'One empty seat at each end of every car. Those are the cabs. Who’s driving the train?');
    w.flag('measured-taps');
    w.flag('empty-cabs');
  } else if (listen.id === 'count') {
    const count = { x: 8.69, y: 2.78 };
    await d.look(count, 0.69, { line: 1, at: count, wide: 0.69 });
    await d.say(as('ilyrene'), 'The gaps are at the ends. That’s where the cabs are. Twelve cars, twenty-four empty driver’s seats. Who’s driving?');
    w.regard('ilyrene', 1);
    w.flag('empty-cabs');
  } else if (listen.id === 'cut') {
    await d.look({ x: 9, y: 2.1 }, 0.31);
    await d.showObject('street-air', true);
    await d.look({ x: 9, y: 2 }, 0.36, { acting: 'hatch-keys' });
    await d.say(null, 'Hot air pours out. A hand reaches up through the hatch and presses a set of keys into yours. You feel the flat side of a wedding ring.');
    await d.showObject('ring-hand', false, false);
    w.flag('cold-air');
  } else {
    await d.cue('knock');
    await d.showObject('street-answer', true);
    await d.say(null, 'One tap for each of you. Then you start again, in case they missed it. When your knuckles ache, Sylvie takes over.');
    w.flag('tapping-back');
  }
  await d.look({ x: 9.35, y: 2.38 }, 0.74);
  w.did('Car Three is four feet under Plover Street. ' + (listen.id === 'count' ? 'Ilyrene counted twenty-four empty cabs.'
    : listen.id === 'measure-taps' ? 'You counted twenty-four empty cabs with Linnet’s ruler.'
    : listen.id === 'cut' ? 'A passenger passed you the train keys.' : 'The riders know your knock.'));
  await d.say(ALBA, 'Take the little lift to the school depot. Follow the service tunnel to the train. I’ll stay up here and listen.');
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
    await d.say({ ...SYLVIE, acting: { schoolBell: 'listen' } }, 'That bell under the market. Two rings, a little gap for the stragglers. That’s my school bell. They’re calling the roll.');
    await d.say({ ...SYLVIE, acting: { schoolBell: 'drive' } }, 'Dad signed the slip for a class trip to First Station. I was nine. By lunchtime I knew how to drive a train.');
    await d.say({ ...SYLVIE, acting: { schoolBell: 'class' } }, 'We all did. There were thirty of us in my class. Come on. I’ll take you down to the school.');
    w.flag('drivers-class');
    w.did('Sylvie’s school took thirty children to First Station. Every one of them came back a driver.');
  },
};
