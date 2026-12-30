import type { Cast } from '../rules/monster';
import type { Director } from './director';
import { ALBA, here } from './number-six';
import { as, only } from './people';
import { foundBefore } from './pack';
import type { World } from './world';

const red = { x: 13, y: 7 }, boss = here(ALBA, 'alba', 11, 7, 13, 7);
const glass = { x: 13.25, y: 7.14 }, table = { x: 12.52, y: 3.91 };

async function investigate(d: Director, w: World) {
  let asked = false;
  for (;;) {
    const find = await d.roam([
      { id: 'soap', label: 'Check the coin return', at: { x: 9, y: 1 }, height: 1.4, done: w.has('suds-coin'),
        gatherAt: [{ x: 7, y: 2 }, { x: 6, y: 2 }, { x: 7, y: 3 }, { x: 6, y: 3 }] },
      { id: 'pipes', label: 'Follow the water', at: { x: 11, y: 10 }, footprint: [{ x: 11, y: 10 }], done: w.has('suds-pipe'),
        gatherAt: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 10, y: 9 }, { x: 9, y: 9 }] },
      { id: 'drum', label: 'Look inside Big Red', at: red, footprint: [red], height: 2.8, done: w.has('suds-glass'),
        gatherAt: [{ x: 12, y: 7 }, { x: 12, y: 8 }, { x: 12, y: 6 }, { x: 10, y: 7 }] },
      { id: 'dryer', actor: boss.id, label: 'Help Alba', at: boss.at, height: 3.2, purpose: 'lead' },
    ]);
    if (find === 'soap') {
      w.flag('suds-coin');
      await d.look({ x: 8.82, y: 1.02 }, 0.36);
      await d.showObject('sock-quarter', true);
      await d.say(null, 'A stack of quarters. On each one, in place of a head, a little red sock with two gold stripes. Another quarter drops at the end of the rinse.');
      await d.showObject('sock-quarter', false);
      await d.say(ALBA, 'It’s been trying to pay us to take the washing out.');
    }
    if (find === 'pipes') {
      w.flag('suds-pipe');
      await d.look({ x: 11.11, y: 10.39 }, 0.54);
      await d.say(null, 'Three red socks caught in the filter. The pipe beneath them is sputtering. A beat, a breath, another beat.');
      if (w.has('blue-ration')) await d.say(ALBA, 'That’s the other ward coming on. They get ten minutes of air, we get ten minutes of hot water.');
      else await d.say(null, 'A little of the school choir makes it through. They’re getting to the hard part.');
    }
    if (find === 'drum') {
      w.flag('suds-glass');
      await d.look(glass, 0.41, { acting: 'sock-in-glass' });
      await d.say(null, 'A trouser leg. A towel. One little striped sock, pressed against the glass. It stays there while everything else goes round.');
      await d.say(ALBA, 'It was banging on my front door last night. I thought it wanted the rest of my sandwich.');
    }
    const backAtAlba = find === 'dryer' && asked;
    asked = true;
    const match = w.has('suds-pipe') && w.has('suds-coin');
    const fix = await d.choose(ALBA, match ? 'That sock on the quarter. What if Big Red’s looking for its mate?' : 'How do we get those keys out of Big Red?', [
      ...only(match, { id: 'match-sock', text: 'Find the missing sock in the filter.', why: 'Compare the three socks with the coin' }),
      ...only(w.has('suds-coin'), { id: 'refund', text: 'Take the refund. Open the door at the end of the rinse.' }),
      ...only(w.has('suds-pipe') && !w.has('blue-ration'), { id: 'purge', text: 'Open the air valve on the downbeat.', why: 'Fin’s choir' }),
      ...only(w.along('pip'), { id: 'pockets', text: 'Pip, can you pick a moving pocket?' }),
      { id: 'stop', text: 'Pull out the fuse without getting wet.', check: { skill: 'crafting', dc: 21 } },
      ...only(!match && !backAtAlba, { id: 'more-suds', text: '“Let me look around a little longer.”', why: w.has('suds-pipe') ? 'Check the coin return' : w.has('suds-coin') ? 'Follow the water' : 'Look for clues' }),
      { id: 'scrap', text: 'Break up the machines.', why: 'Fight the runaway washers' },
      { id: 'cut', text: 'Shut off the main. Empty the tanks.', why: 'The new flats won’t have running water' },
    ]);
    if (fix.id !== 'more-suds') return fix;
  }
}

async function matchSocks(d: Director, w: World) {
  await d.look({ x: 11.13, y: 10.42 }, 0.49);
  const tried = new Set<string>();
  for (;;) {
    const pick = await d.choose(null, 'Which sock do you hold up to the glass?', [
      { id: 'dots', text: 'The one with white spots.' },
      { id: 'stripes', text: 'The one with two gold stripes.' },
      { id: 'heels', text: 'The one with a black heel.' },
    ].filter(s => !tried.has(s.id)));
    if (pick.id === 'stripes') break;
    tried.add(pick.id);
    await d.say(null, pick.id === 'dots' ? 'The polka dots make it sneeze. A quarter shoots out. Two gold stripes on the cuff.'
      : 'Big Red shakes from side to side. The black heel comes away on your thumb. A bit of coal. No gold stripes underneath.');
  }
  await d.look(glass, 0.44);
  await d.showObject('found-socks', true);
  await d.say(null, 'The two socks stand side by side on top of Big Red. The left one leans over until the cuffs touch.');
  await d.say(ALBA, 'A missing sock poster. On every quarter. And I’ve been spending them on soap.');
  w.flag('matched-pair');
}

async function reward(d: Director, w: World) {
  if (foundBefore(w.tale, 'snail')) {
    w.earn(16);
    await d.say(ALBA, 'You already found the Tin Snail? Then this is yours. 16 silver. That’s the reward for finding the other sock.');
  } else {
    await d.look({ x: 11.63, y: 10.67 }, 0.37);
    await d.showObject('snail-reward', true);
    await d.look({ x: 11.63, y: 10.67 }, 0.37, { acting: 'snail-ticket' });
    w.openChest({ id: 'snail', stamp: 'sprint', source: 'Suds on Eighth', scene: 'laundry' });
    await d.say(null, 'A Tin Snail inches out of the filter on a little wheel. It’s towing a ticket that says REWARD. You have to wait a while for the D.');
  }
}

export async function laundry(d: Director, w: World) {
  await d.scene('laundry', 'day');
  await d.crowd([boss]);
  await d.showObject('big-red', true);
  await d.showObject('suds-filter', true);
  await d.look({ x: 11.7, y: -0.77 }, 0.74);
  await d.say(null, 'Suds on Eighth. A sign over the machines says PLEASE REMOVE ALL LOOSE CHANGE. Everything in the room is vibrating.');
  const beside = { x: 12.16, y: 7 };
  await d.look(beside, 0.47, { acting: 'trouser-pocket' });
  await d.say(ALBA, 'See those blue trousers going round in Big Red? Mine. All thirty keys to the flats are in the pocket.');
  await d.say(ALBA, 'Yesterday I went home for lunch. Big Red followed me. I ate my sandwich up a tree.');
  const fix = await investigate(d, w);
  if (fix.id === 'scrap' || fix.passed === false) {
    if (fix.passed === false) await d.say(null, 'You get the fuse. A second later it springs out of your hand and shoots back into the box.');
    await d.say(ALBA, 'Mind your knees. They’ll knock you flat. Anything electrical ought to short them out.');
    await d.say(null, w.has('suds-coin') ? 'One of the sock quarters is still warm. The others have turned back into buttons.'
      : 'The coin return rattles. A single quarter rolls across the floor to you. In place of a head it has a little red sock.');
    await d.say(ALBA, 'Hit one or tip it over and the slot pops open. Get beside it and give it the quarter. That’ll stop one, anyway.');
    await d.showObject('big-red', false);
    await d.showObject('suds-filter', false);
    await d.crowd([]);
    const washers: Cast[] = [
      { id: 'spin-cycle', name: 'Big Red', at: red, hp: 36, look: { ...ALBA.look, body: 'washer', tint: '#cf493a', scale: 1.14, features: [] } },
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
      await d.showObject(w.has('red-returned') ? 'red-return' : 'white-return', true);
      await d.look({ x: 14.55, y: 0.32 }, 0.5, { line: 1, at: { x: 14.55, y: 0.32 }, wide: 0.5 });
      await d.say(ALBA, result.paidWasher + ' is back against the wall. Still plugged in. I’d love to know where it went to get the extension cord.');
    }
    await d.look(table, 0.41);
    await d.showObject('blue-sock', true);
    await d.showObject('washer-keys', true);
    await d.say(null, w.has('red-returned') ? 'Big Red gives a little cough. A long blue sock lands on the table. Out slides the key ring.'
      : 'One last sock arcs out of the wreckage. The key ring tumbles out of it.');
  } else if (fix.id === 'cut') {
    w.flag('dry-flats');
    await d.showObject('washer-quiet', true);
    await d.look(table, 0.5);
    await d.showObject('washer-keys', true);
    await d.say(null, 'The drums slow to a stop. Alba wrings out a pair of trousers and tips thirty front-door keys onto the table.');
  } else {
    if (fix.id === 'pockets') {
      await d.say(as('pip'), 'Yes. Can you keep a straight face? This used to be my first act.');
      w.regard('pip', 1);
    }
    if (fix.id === 'match-sock') await matchSocks(d, w);
    await d.look(glass, 0.51);
    await d.showObject('washer-quiet', true);
    await d.showObject('washer-keys', true);
    await d.look(table, 0.39);
    await d.say(null, 'The door swings open. In the middle of a great warm ball of towels is a pair of work trousers, folded neatly in half. Something jingles.');
    w.flag('suds-open');
    if (w.has('matched-pair')) await reward(d, w);
  }
  await d.say(ALBA, 'I’ve been handing out bus tickets all week. Tonight I can put a key on the table for every family on Plover Street.');
  if (w.has('clinic-load')) {
    w.flag('clinic-rooms');
    await d.say(ALBA, 'Joe’s given your bed to the night nurse. You’re at Number Six, he says. She did two shifts standing up.');
    if (w.has('tonic')) await d.say(ALBA, 'Tonic’s got the night nurse’s shoes again. Joe had to carry her to work. The nurse, I mean.');
  }
  w.did(w.has('dry-flats') ? 'Alba has thirty keys. The flats on Eighth still need water.' : 'Alba can offer every household on Plover Street a flat on Eighth.');
}
