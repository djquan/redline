import { RAIL_START, RAIL_END } from '../rules/trolley';
import type { Cast } from '../rules/monster';
import type { Chapter, Director } from './director';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, here } from './number-six';
import { as, only } from './people';
import type { World } from './world';

export const SHIFTS = [
  { id: 'laundry', name: 'Alba · Clear the laundry', aim: 'Find thirty families somewhere to live.' },
  { id: 'roofs', name: 'Kavi · Test the high road', aim: 'Keep the train away from Plover Street.' },
  { id: 'exchange', name: 'Luz · Call the train', aim: 'Give the missing passengers a voice.' },
] as const;

export function remaining(w: World) {
  return SHIFTS.filter(job => !w.has('shift-' + job.id));
}

async function laundry(d: Director, w: World) {
  await d.scene('laundry', 'day');
  const boss = here(ALBA, 'alba', 6, 5, 9, 5);
  await d.crowd([boss]);
  await d.look({ x: 8, y: 4.6 }, 1.1);
  await d.say(null, 'Suds on Eighth. A sign over the machines says PLEASE REMOVE ALL LOOSE CHANGE. Everything in the room is vibrating.');
  await d.say(ALBA, 'The keys to the flats are in the big red one. I know this because those are my trousers.');
  await d.say(ALBA, 'I went home for lunch and the laundry came after me. Had to climb a tree.');
  const find = await d.roam([
    { id: 'soap', label: 'Check the coin return', at: { x: 9, y: 1 }, height: 1.4 },
    { id: 'pipes', label: 'Follow the water', at: { x: 11, y: 10 } },
    { id: 'dryer', actor: boss.id, label: 'Help Alba', at: boss.at, height: 3.2, purpose: 'lead' },
  ]);
  if (find === 'soap') {
    w.flag('suds-coin');
    await d.say(null, 'A stack of quarters. Each bears a small red sock instead of a head. Every time a machine gets to the rinse cycle, another quarter comes out.');
    await d.say(ALBA, 'It’s been trying to pay us to take the washing out.');
  }
  if (find === 'pipes') {
    w.flag('suds-pipe');
    await d.say(null, 'The inlet pipe is sputtering. A beat, a breath, another beat.');
    if (w.has('blue-ration')) await d.say(ALBA, 'That’s the other ward coming on. They get ten minutes of air, we get ten minutes of hot water.');
    else await d.say(null, 'A little of the school choir makes it through. They’re getting to the hard part.');
  }
  const fix = await d.choose(ALBA, 'There it goes again. What do you want to try?', [
    ...only(w.has('suds-coin'), { id: 'refund', text: 'Take the refund. Open the door at the end of the rinse.' }),
    ...only(w.has('suds-pipe') && !w.has('blue-ration'), { id: 'purge', text: 'Open the air valve on the downbeat.', why: 'Fin’s choir' }),
    ...only(w.along('pip'), { id: 'pockets', text: 'Pip, can you pick a moving pocket?' }),
    { id: 'stop', text: 'Pull out the fuse without getting wet.', check: { skill: 'crafting', dc: 21 } },
    { id: 'scrap', text: 'Break up the machines.', why: 'Fight the runaway washers' },
    { id: 'cut', text: 'Shut off the main. Empty the tanks.', why: 'The new flats won’t have running water' },
  ]);
  if (fix.id === 'scrap' || fix.passed === false) {
    if (fix.passed === false) await d.say(null, 'You get the fuse. A second later it springs out of your hand and shoots back into the box.');
    await d.say(ALBA, 'Mind your knees. They’ll knock you flat. Anything electrical ought to short them out.');
    await d.say(null, w.has('suds-coin') ? 'One of the sock quarters is still warm. The others have turned back into buttons.'
      : 'The coin return rattles. A single quarter rolls across the floor to you. In place of a head it has a little red sock.');
    await d.say(ALBA, 'Hit one or tip it over and the slot pops open. Get beside it and give it the quarter. That’ll stop one, anyway.');
    await d.crowd([]);
    const washers: Cast[] = [
      { id: 'spin-cycle', name: 'Big Red', at: { x: 13, y: 7 }, hp: 36, look: { ...ALBA.look, body: 'washer', tint: '#cf493a', scale: 1.14, features: [] } },
      { id: 'spin-cycle', name: 'Permanent Press', at: { x: 16, y: 4 } },
      { id: 'spin-cycle', name: 'Delicates', at: { x: 17, y: 2 }, hp: 18, round: 2 },
    ];
    await d.meet(washers);
    const result = await d.fight(washers, { kind: 'slay', quarter: true });
    w.afterFight(result);
    await d.crowd([boss]);
    if (result.defeated !== 0) w.flag('suds-scrapped');
    if (result.paidWasher) {
      w.flag('suds-spared');
      if (result.paidWasher === 'Big Red') w.flag('red-returned');
      await d.say(ALBA, result.paidWasher + ' is back against the wall. Still plugged in. I’d love to know where it went to get the extension cord.');
    }
    await d.say(null, w.has('red-returned') ? 'Big Red gives a little cough. A long blue sock lands in Alba’s lap. The key ring is inside it.'
      : 'One last sock arcs out of the wreckage. The key ring is inside it.');
  } else if (fix.id === 'cut') {
    w.flag('dry-flats');
    await d.say(null, 'The drums slow to a stop. Alba wrings out a pair of trousers and tips thirty front-door keys onto the table.');
  } else {
    if (fix.id === 'pockets') {
      await d.say(as('pip'), 'Yes. Can you keep a straight face? This used to be my first act.');
      w.regard('pip', 1);
    }
    await d.say(null, 'The door swings open. In the middle of a great warm ball of towels is a pair of work trousers, folded neatly in half. Something jingles.');
    w.flag('suds-open');
  }
  await d.say(ALBA, 'I’ve been putting people on buses all week. Tonight I get to give them a key.');
  if (w.has('clinic-load')) {
    w.flag('clinic-rooms');
    await d.say(ALBA, 'Joe says you won’t need the bed he saved you. I can put a nurse in it. That gives us a night shift.');
  }
  w.did(w.has('dry-flats') ? 'Alba has thirty keys. The flats on Eighth still need water.' : 'Alba can offer every household on Plover Street a flat on Eighth.');
}

async function roofs(d: Director, w: World) {
  await d.scene('roofs', 'dusk');
  const driver = here(KAVI, 'kavi', 7, 6, 9, 7);
  await d.crowd([driver]);
  await d.look({ x: 10.3, y: 6.4 }, 1.4);
  await d.say(null, 'Above the market, the rails narrow to a bright line against the sky. Far below, a man is frying onions.');
  await d.say(KAVI, 'I don’t look down. Sometimes I have to shut my eyes to tie my shoes.');
  await d.say(KAVI, 'That trolley’s loaded with iron. Weighs as much as a full car. If we can send it to the other side, we can bring the train this way.');
  const study = await d.roam([
    { id: 'flower', label: 'Inspect the rooftop garden', at: { x: 3, y: 11 } },
    { id: 'wire', label: 'Try the far phone', at: { x: 19, y: 2 }, height: 2.8 },
    { id: 'weight', label: 'Test the trolley', at: RAIL_START, footprint: [RAIL_START, { ...RAIL_START, x: RAIL_START.x + 1 }], purpose: 'lead' },
  ]);
  if (study === 'flower') {
    w.flag('garden-wire');
    await d.say(null, 'A runner bean has wound itself around the brake cable. The bean’s a yard long. The cable is down to its last strand.');
    if (w.has('green-bench-gone')) await d.say(null, 'Behind the pot a familiar bus bench is putting out tentative little leaves.');
  } else if (study === 'wire') {
    w.flag('far-phone');
    await d.say(null, 'You ring the market. Over the sizzle of onions a man says, “Take the brake off both ends this time.”');
  } else await d.say(null, 'The handle is still warm. The car has been out here a long time.');
  if (w.has('shift-exchange')) await d.say(KAVI, 'You got a voice through? All I ever heard was the wheels. I didn’t know if there was anybody left.');
  await d.say(KAVI, 'I was up here with Sylvie when the last test failed. I lost my nerve. I told her the line wasn’t safe.');
  const test = await d.choose(KAVI, 'I’d like to be the one to send it across this time.', [
    ...only(w.has('garden-wire'), { id: 'splice', text: 'Mend the brake cable first. Then let Kavi try.' }),
    ...only(w.has('far-phone'), { id: 'call', text: 'Release the far brake on the cook’s signal.' }),
    ...only(w.along('grukka'), { id: 'rope', text: 'Grukka, belay us from the garden.' }),
    { id: 'run', text: 'Run alongside and catch the brake.', check: { skill: 'acrobatics', dc: 21 } },
    { id: 'lights', text: '“You take the brake. I’ll push.”', why: 'Fight · Get the trolley across in three pushes' },
    { id: 'crawl', text: 'Unload half the ballast. Walk the trolley across.', why: 'Test half a car’s weight at a time' },
  ]);
  const contested = test.id === 'lights' || test.passed === false;
  if (contested) {
    if (test.passed === false) await d.say(null, 'You miss the handle by an inch. Kavi catches you by the belt. Far off a whistle blows.');
    await d.say(KAVI, 'Here come the toll collectors. They still reckon we owe them for the first test.');
    await d.say(KAVI, 'Three good pushes should do it. Give me a round between each to set the brake.' +
      (w.party().length > 1 ? ' Take turns. I want every hand I can get on this crew.' : ' Come and find me after. I’ll show you what this handle does.'));
    await d.crowd([]);
    const collectors: Cast[] = [
      { id: 'archer-sentry', name: 'The Roof Tax', hp: 24, easeBy: [2, 1] }, { id: 'orc-scrapper', name: 'Crossing Guard' },
      { id: 'imp', name: 'Interest', round: 2 }, { id: 'imp', name: 'Compound Interest', round: 3 },
    ];
    await d.meet(collectors);
    const crossing = await d.fight(collectors, { kind: 'trolley', start: RAIL_START });
    w.afterFight(crossing);
    if (crossing.trainedCrew) w.flag('brake-crew');
    await d.showObject('roof-crossed', true, true);
    await d.crowd([here(KAVI, 'kavi', RAIL_END, 7, 13, 7)]);
  } else if (test.id === 'rope') {
    await d.say(as('grukka'), 'Tie the rope round your middle. If you’re going over the edge, we’re all going. I find that helps.');
    w.regard('grukka', 1);
  }
  if (!contested) {
    await d.look({ x: 13.5, y: 8 }, 1.17);
    await d.showObject('roof-crossed', true, true);
  }
  await d.say(null, 'The trolley comes to rest on the far roof. Kavi is still making the little winding motion with his hand.');
  await d.look(contested ? { x: RAIL_END, y: 7 } : driver.at, 1.17);
  if (w.has('brake-crew')) {
    await d.say(KAVI, 'Hold out your hands. See that line of green paint? You’re qualified now. If the train comes this way I’ll put you on the brakes.');
    w.did('Kavi certified you to work the roof brakes. You’ve got the paint to prove it.');
  }
  if (test.id === 'crawl') w.flag('light-rail');
  else w.flag('high-rail');
  await d.say(KAVI, test.id === 'crawl' ? 'Half loads. I can do that. We’ll have to put the other half on foot.'
    : 'Go on. Look down. I’m doing it. There, the fellow with the big pan. That’s my brother.');
  w.did(test.id === 'crawl' ? 'The high road will carry half a load. Some passengers will need to walk.' : 'Kavi proved a full train can cross above the houses.');
}

export const MAY = { name: 'May Flowers · on the phone', look: { ...LUZ.look, skin: '#653924', hair: '#c4c9bb', cloth: '#ba6239', features: ['glasses' as const] } };

async function exchange(d: Director, w: World) {
  await d.scene('exchange', 'night');
  const luz = here(LUZ, 'luz', 8, 2, 9, 1);
  await d.crowd([luz]);
  await d.look({ x: 9.2, y: 2 }, 0.94);
  await d.say(null, 'The Telephone Exchange. Every receiver is off the hook. A light on the board flashes three times, then once, then four times.');
  await d.say(LUZ, 'We hear the word “please” and the call cuts out. The switchboard lights up like that all the way to the end of the line.');
  if (w.has('clock-read')) await d.say(LUZ, 'I tried the connection on Sylvie’s clock. Eighty-three names in the third car. Our caller’s the first one.');
  const listen = await d.roam([
    { id: 'cord', label: 'Trace the patch cord', at: { x: 8, y: 0 }, height: 3.4 },
    { id: 'book', label: 'Read the call book', at: { x: 9, y: 6 } },
    { id: 'receiver', label: 'Take a receiver', at: { x: 1, y: 7 }, purpose: 'lead', height: 2.8 },
  ]);
  if (listen === 'cord') await d.say(null, 'The cord starts at a sign marked CAR, passes through ROW, and ends at SEAT. Three flashes. One. Four.');
  if (listen === 'book') {
    w.flag('flowers-book');
    await d.say(null, 'The first entry for Car Three. “Flowers, May. Aisle seat, front row, fourth from the door. Please keep her case upright.”');
  }
  const dial = await d.choose(LUZ, 'What number are you trying?', [
    { id: '341', text: '3 · 4 · 1' }, { id: '314', text: '3 · 1 · 4' }, { id: '413', text: '4 · 1 · 3' },
    ...only(w.along('fizzwick'), { id: 'play', text: 'Fizzwick, play the rhythm back to her.' }),
    { id: 'all', text: 'Ring the whole car.' },
  ]);
  if (dial.id === 'play') {
    await d.say(as('fizzwick'), 'Three, one, four. Lovely time for a waltz, provided you’ve got a limp.');
    w.regard('fizzwick', 1);
  } else if (dial.id !== '314') {
    await d.say(null, dial.id === 'all' ? 'Eighty-three receivers come off their hooks at once. It sounds like a great flock of birds taking flight.'
      : 'A man answers. You hear him call, “It’s for the lady with the jars.” The phone passes from hand to hand.');
    w.flag('party-line');
  }
  await d.say(MAY, '…please.');
  await d.say(LUZ, 'Hello? Can you hear me?');
  await d.say(MAY, 'I can hear you just fine. Stop ringing me, please. There’s a baby in the next seat and I’ve just got her off.');
  if (w.has('flowers-book')) await d.say(MAY, 'Yes, that’s me. May Flowers. My mother had a wonderful sense of humor. Her name was April.');
  if (w.has('porchlight')) {
    await d.say(null, 'You read her the name on the tomato packet. For a moment the only sound on the line is a little snore at the other end.');
    await d.say(MAY, 'That’s my mother. Was there any seed left? Will you bring it to me? I’ll be the one in two coats.');
    w.flag('heard-flowers');
  }
  await d.say(MAY, 'We’ve got a view of your street from under the floor. I can see the nails in the soles of your shoes.');
  await d.say(MAY, 'Twelve cars. Eight full of people. The other four are full of their things.');
  const word = await d.choose(MAY, 'They’ve asked me to speak for the whole train. What are my options?', [
    { id: 'break', text: 'Ask them to uncouple. The passenger cars can come through first.', why: 'Leave the luggage behind' },
    { id: 'wait', text: 'Tell the hearing exactly what you’re afraid to lose.' },
    ...only(!w.has('party-line') || w.has('clock-read'), { id: 'live', text: 'Stay on the line. Let all eight cars speak.', why: 'Put the hearing through to the train' }),
  ]);
  if (word.id === 'live') {
    w.flag('live-witness');
    await d.say(null, 'You tape the receiver to the switchboard. On the other end, May takes the first vote. Somebody asks her to count the baby.');
  } else if (word.id === 'break') {
    w.flag('cut-cars');
    await d.say(MAY, 'I’ll ask. You’ll have to send somebody after the rest. Six jars in my case. Five full of soil. My husband’s in the other one.');
  } else {
    w.flag('flowers-witness');
    await d.say(MAY, 'Well. Some of us are carrying the last things there are of the places we came from. I’ve got six jars of soil. Nothing else will grow our tomatoes.');
  }
  await d.say(LUZ, 'I’m going to sit here for a bit. She’s put the receiver down by the window. You can hear them all breathing.');
  w.did(w.has('live-witness') ? 'Luz patched the whole train through to the hearing.' : 'May Flowers will speak for the train at the hearing.');
}

const work = { laundry, roofs, exchange };

export const CITY_JOBS: Chapter[] = ['One Hour on the Clock', 'The Second Shift'].map((title, i) => ({
  id: 'shift-' + (i + 1), title, place: CITY_ACT,
  lead(_w, scene) {
    if (scene === 'market') return i ? 'Pick one last job before the hearing.' : 'You have time for two jobs. Choose the first.';
    return SHIFTS.find(s => s.id === scene)?.aim ?? 'Get back to Union Market before the hearing.';
  },
  async play(d, w) {
    await d.scene('market', i ? 'dusk' : 'day');
    const available = remaining(w);
    const staff = { laundry: here(ALBA, 'alba', 11, 9, 9, 8), roofs: here(KAVI, 'kavi', 8, 8, 10, 8), exchange: here(LUZ, 'luz', 10, 7, 9, 8) };
    await d.crowd(available.map(j => staff[j.id]));
    await d.look({ x: 9.2, y: 8.5 }, 0.95);
    await d.say(null, i ? 'You make it back with two minutes to change your shoes. Somebody has put a line through the first job.'
      : 'The names of the people who need help are written on luggage tags. Each tag is worth ten silver.');
    const pick = await d.choose(null, i ? 'One shift left. The other job will have to wait.' : 'Which tag do you take first?',
      available.map(j => ({ id: j.id, text: j.name, why: j.aim })));
    const job = available.find(j => j.id === pick.id)!;
    await work[job.id](d, w);
    w.flag('shift-' + job.id);
    w.earn(10);
    if (i) {
      await d.say(null, 'The lamps along the street come on. The hearing starts in ten minutes.');
      w.grow(await d.grow());
    } else await d.say(null, 'A punch through the tag. Ten silver in your palm. One more shift before dark.');
  },
}));
