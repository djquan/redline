import type { Cast } from '../rules/monster';
import type { Chapter, Speaker } from './director';
import { VERA } from './furnace';
import { JOE } from './long-table';
import { here } from './number-six';
import { TRAVELLER, as, only } from './people';
import { relief } from './relief-shift';

const firebox: Cast[] = [
  { id: 'night-shift', facing: { x: 13, y: 9 }, hpByParty: [21, 35, 43, 58], feats: ['time-cards'], at: { x: 12, y: 6 } },
  { id: 'ticket-hound', at: { x: 14, y: 5 } },
  { id: 'ticket-hound', at: { x: 15, y: 7 }, round: 2 },
  { id: 'red-kite', at: { x: 14, y: 2 }, round: 2 },
];

export const TURBINE: Chapter['play'] = async (d, w) => {
  const crew = [here(VERA, 'vera', 8, 6, 12, 6)];
  await d.scene('kiln', 'night');
  await d.crowd(crew);
  await d.look({ x: 8, y: 4.5 }, 1.14);
  await d.say(null, 'Furnace No. 3. An empty work jacket hangs from every hook. Inside each collar a name and a number of hours.');
  await d.say(VERA, 'Steam. That’s what you do with a river when you’ve got a furnace. I can get the lights on downstairs too, if I can get near that boiler.');
  if (w.has('orange-union')) await d.say(VERA, 'They locked us out. We’ve had three weeks on the picket and one of the lads is getting quite good at the banjo.');
  else if (w.has('orange-reversed')) await d.say(VERA, 'When we turned the belt round, the day shift got their hours back. We came in at midnight to do the same for the rest.');
  else if (w.has('orange-forgot')) await d.say(VERA, 'I traced your morning down the pipes. Bought the ward six minutes of hot water while we got the spare boiler lit. Enough for four baths.');
  await d.meet(firebox);
  await d.look({ x: 12.5, y: 6.4 }, 0.64);
  await d.say(null, 'A stove walks out of the dark. There are twenty-three time cards caught between the bars of the grate. Inside, twenty-three pairs of hands are still shoveling.');
  await d.say(VERA, 'All the hours the night crew fed the fire. We went home. They kept going.');
  await d.look({ x: 9.4, y: 5.4 }, 1.07);
  const choose = await d.choose(VERA, 'They’ve never heard the end of a shift.', [
    ...only(w.has('blue-waltz'), { id: 'dance-out', text: '“Vera, how did you and Imogen get round that scratch?”', why: 'Play the first dance you saved' }),
    ...only(w.has('orange-union') || w.has('orange-reversed'), { id: 'march', text: 'Get the other shift to come in and take over.', why: 'Your friends at the Works' }),
    ...only(w.has('playground-song'), { id: 'meal-bell', text: 'Teach them the song the children sing at recess.', why: 'Give the hands a break' }),
    { id: 'whistle', text: 'Let the steam out through the six o’clock whistle.', check: { skill: 'crafting', dc: 27 }, why: 'On a miss, fight the stove' },
    { id: 'firebox', text: 'Break the grate. Let the hands out.', why: 'Fight · Defeat the Night Shift' },
    { id: 'punch-out', text: 'Find the hours a better job.', why: 'Ask the hospital what they need' },
  ]);
  if (choose.id === 'firebox' || choose.passed === false) {
    if (choose.passed === false) await d.say(null, 'A ragged puff. The whistle comes off in your hand.');
    await d.say(VERA, 'Its shovel throws hot coals. Stay off the oil. Take the stove down and the yard dogs will go quiet.');
    await d.say(VERA, 'If it hits you, look for a loose card. Clock somebody out, you cool the fire. Borrow an hour and you’ll move like lightning. Mind who’s working that hour.');
    await d.crowd([]);
    const result = await d.fight(firebox, { kind: 'leader', id: 'foe-0' }, 'oil');
    w.afterFight(result);
    await d.crowd(crew);
    w.flag('grate-down');
    await d.say(null, 'Out come the cards in a scatter of hot ash. You pick one up by the edge. A little handprint in the soot on your thumb.');
    const { clocked, borrowed } = result.hours ?? { clocked: [], borrowed: [] };
    if (clocked.length) {
      await d.say(VERA, `${clocked[0]} was first out. Look at the back of the card. See that little square with the chimney?`);
      await d.say(null, 'A house in pencil. Two black fingerprints where the windows ought to be. Somebody inside is waving.');
      w.flag('clocked-out');
      w.did('You rang out the end of a shift for ' + clocked.join(', ') + '.');
    }
    if (borrowed.length) {
      const names = borrowed.join(', ');
      const cover = await d.choose(VERA, `${names}. Red ink. Means they’ll be called back in on Saturday to make up the time. Who do I put down on the sheet?`, [
        { id: 'cover-shift', text: '“Give me the early shift. I can still get to the party.”', why: 'Work off the borrowed time yourself' },
        { id: 'leave-shift', text: '“Leave the sheet the way it is.”', why: 'The crew will have to come in' },
      ]);
      w.flag(cover.id);
      const early = cover.id === 'cover-shift';
      await d.say(VERA, early ? 'Lunch pail’s on the hook by the door. I don’t know what you like, so it’s going to be egg.'
        : 'Right. I’ll make the calls. I know one of them’s got a wedding.');
      w.did(`You borrowed time from ${names}. ` + (early ? 'You signed up to work it off on Saturday.' : 'The crew owes a Saturday shift.'));
    }
  } else {
    if (choose.id === 'punch-out') {
      await d.look({ x: 1, y: 12 }, 0.64);
      await d.say(null, 'You call the children’s ward. The night nurse answers on the first ring.');
      const ask = await d.choose({ name: 'Night nurse · on the phone' }, 'Hands? Lord, yes. What can they do?', [
        { id: 'ward-hands', text: '“Most of them can hold on to something.”' },
        { id: 'ward-heat', text: '“I’ve never known a pair of warmer hands.”' },
      ]);
      w.flag(ask.id);
      await d.say(null, ask.id === 'ward-hands' ? 'The nurse puts a word down the pipe. The first two hands out go straight through the wall to help a boy who’s learning to walk.'
        : 'Ten minutes later the babies come out of their baths into hot towels. The nurse rings back to see if they’d like to stay.');
    } else if (choose.id === 'dance-out') {
      await d.look({ x: 8, y: 6 }, 0.74, { acting: { sleeve: 'waltz' } });
      await d.say(VERA, 'She’d lift the needle. I’d sing the missing bit. Here, give me that.');
      await d.say(null, 'The old loudspeakers come on. At the first skip Vera starts to sing. Forty-six hands reach out through the grate and take one another by the wrist.');
      await d.say(null, 'By the last bar the shovel is lying on the floor. Vera picks up the record and puts it inside her jacket.');
      w.flag('waltz-home');
      w.did('You gave Vera back her first dance. The night crew knew the steps.');
    } else if (choose.id === 'meal-bell') {
      await d.say(null, 'At the word “bum” the shoveling stops. Twenty-three pairs of hands come out to clap.');
    } else if (choose.id === 'march') {
      await relief(d, w, crew[0]!);
    } else await d.say(null, 'Six o’clock, loud and long. One by one the time cards drop into the tray.');
    if (choose.id !== 'march') await d.meet([]);
  }
  await d.look({ x: 8.6, y: 5 }, 0.94);
  await d.say(VERA, 'I used to go home with my hands shaking. I thought it was the weight of the shovel.');
  await d.say(null, 'Vera turns the wheel on the inlet. For a few seconds the whole building is full of cloud. Then a line of little yellow lights comes on, all the way down the stairs.');
  w.flag('turbine');
  w.did('The Memory Works took half the river. The night shift clocked out. The signal box has power.');
};

const host: Required<Speaker> = {
  name: 'Mrs. Glass', look: { ...TRAVELLER, hair: '#e2ceaf', cloth: '#521635', accent: '#efbb48', features: ['glasses', 'mantle'] },
};
const collectors: Cast[] = [
  { id: 'grandfather', at: { x: 9, y: 6 }, facing: { x: 10, y: 8 }, hpByParty: [24, 39, 55, 72], easeBy: [2, 1] },
  { id: 'red-kite', at: { x: 13, y: 5 } },
  { id: 'red-kite', at: { x: 13, y: 8 } },
  { id: 'red-kite', at: { x: 16, y: 6 }, round: 2 },
];
const waiters = [here(JOE, 'joe', 9, 6, 10, 5), here(host, 'host', 10, 5, 9, 6)];

export const LONG_HOUR: Chapter['play'] = async (d, w) => {
  await d.scene('annuity', 'night');
  await d.crowd(waiters);
  if (w.has('joe-dinner')) {
    await d.showObject('last-plate', false);
    await d.showObject('joe-place', false);
  }
  await d.look({ x: 9.4, y: 5.3 }, 0.81);
  await d.say(null, w.has('silver-twelve') ? 'The Long Table. All twelve chairs are empty. A woman in red is collecting the engraved place cards.'
    : w.has('silver-broken') ? 'The Long Table. A woman in red is picking splinters out of the tablecloth.'
    : 'The Long Table. A woman in red stands between the tables, eating a potato with a little silver fork.');
  await d.say(JOE, 'Mrs. Glass. She owns the minutes between the courses. Tell her about the water.');
  await d.say(host, 'A river? How unusually straightforward. Give it an hour between the fish and the meat. It can take a hundred years to run through that hour. We’ll serve the trout tomorrow.');
  await d.look({ x: 10, y: 0.7 }, 0.62, { acting: 'keyhole' });
  await d.say(null, 'There is room on the clock for a thirteenth hour. There’s a small keyhole beside it.');
  await d.look({ x: 9.3, y: 5.5 }, 0.82);
  if (w.has('joe-dinner')) await d.say(JOE, 'I brought the deed. Turn it over. That’s a receipt for a potato. First meal break I’ve had in eight years.');
  else if (w.has('soup-witness')) await d.say(JOE, 'I said I’d be your witness. I’ve got my old deed right here. The bit they didn’t let me keep a copy of.');
  if (w.has('silver-tab') && !w.has('club-paid')) await d.say(host, 'You still owe us a dinner. We’ll settle that now. Joe, take it out of my share.');
  const hour = await d.choose(host, 'I need an hour somebody owns. You can give me the first hour of your next day off. You can hardly call that dear.', [
    ...only(w.has('soup-witness'), { id: 'deed-hour', text: '“Joe, show her what you signed.”', why: w.has('joe-dinner') ? 'You served the twelfth dinner' : 'The promise at the soup kettle' }),
    ...only(w.has('club-offset') || w.has('orange-bill'), { id: 'heat-hour', text: 'Take an hour from the club’s unpaid heating bill.' }),
    ...only(w.has('silver-twelve'), { id: 'all-hour', text: 'Ask each of the twelve who walked out for five minutes.' }),
    { id: 'day-off', text: 'Give up an hour. Use it to hold the river.', why: 'Lose an hour on your next day off' },
    { id: 'clock-deal', text: '“What would you do with your own hour, Mrs. Glass?”' },
    { id: 'wind-back', text: '“Where do all the missed lunch breaks go?”', why: 'Optional boss · Win back the staff’s time' },
  ]);
  if (hour.id === 'wind-back') {
    await d.say(JOE, 'Back of the clock. They dock you a minute for every plate you chip. Ten if it’s got a little gold rim. Ever served soup on a moving train?');
    await d.say(host, 'Grandfather keeps the minutes. If you can get them out of him, I’ll put in an hour of my own.');
    await d.crowd([here(JOE, 'joe', 10, 8, 9, 6)]);
    await d.meet(collectors);
    await d.look({ x: 9.7, y: 6.8 }, 0.55);
    const wings = w.beside.length ? ' Red wings unfold behind him.' : '';
    await d.say(null, 'A door opens under the dial. Out steps a second clock in white spats.' + wings + ' Joe scoops up a fistful of oyster forks.');
    await d.say(JOE, 'Catch! He winds himself back every round. Get a fork between the teeth. And mind that pendulum!');
    await d.crowd([]);
    const result = await d.fight(collectors, { kind: 'leader', id: 'foe-0' }, undefined, 'pay-hour');
    w.afterFight(result);
    await d.crowd(waiters);
    await d.look({ x: 9.3, y: 5.5 }, 0.82);
    if (result.yielded) {
      w.flag('day-off');
      await d.say(host, 'The first hour of your next day off, as agreed. Joe, will you put those forks back?');
    } else {
      w.flag('hours-returned');
      await d.showObject('lost-minutes', true);
      await d.say(null, 'The case comes apart in a fine rain of brass discs. Each has a name on one side and a number of minutes on the other. Joe holds out his apron to catch them.');
      await d.say(JOE, 'Forty minutes for Annie. Two hours for Len. Good lord. I can take a whole week.');
      await d.say(host, 'The river can have my hour. I’ll wash up. Where do the aprons live?');
      w.did('You won back the lunch breaks at the Annuity Club. Joe has a week off.');
    }
  } else if (hour.id === 'clock-deal') {
    await d.say(host, 'I’d have liked to finish my dinner. My husband always ordered for us. Then he died and I carried on having what he liked.');
    const meal = await d.choose(JOE, 'What shall I put on the stove?', [
      { id: 'glass-ask', text: '“Why don’t you ask her?”' },
      { id: 'glass-soup', text: '“Have we got any of that soup left?”' },
      ...only(w.has('sunday-eye') && !w.has('class-sunday'), { id: 'glass-sunday', text: '“Have you got a sunny window, Mrs. Glass?”', why: 'Give her the shoot of Early Sunday' }),
      ...only(w.has('rescued-seed'), { id: 'glass-seed', text: '“How do you feel about growing your own, Mrs. Glass?”', why: 'Six kinds of potatoes' }),
    ]);
    w.flag(meal.id);
    if (meal.id === 'glass-ask') await d.say(host, 'A fried egg. On bread. And leave the butter here.');
    else if (meal.id === 'glass-soup') await d.say(JOE, 'There’s no end to it. I’ve tried.');
    else if (meal.id === 'glass-sunday') {
      await d.say(host, 'Joe, fetch me the best silver. The one with the swan’s neck. It was a wedding present.');
      await d.look({ x: 9.3, y: 5.5 }, 0.75, { acting: { earlySunday: 'boat' } });
      await d.say(null, 'Mrs. Glass sets the shoot in a silver gravy boat. With the point of her little fork she punches three holes in the bottom.');
      await d.say(host, 'I’ve wanted to do that for thirty years. Now, Joe. What have you got in the way of pickles?');
    } else await d.say(host, 'Oh, I’d need an allotment. And some boots. What a very good idea.');
    await d.say(null, 'Mrs. Glass draws a line under the last course and signs for the hour herself.');
  } else if (hour.id === 'deed-hour') {
    await d.say(JOE, 'An hour for lunch every day. You sold my kitchen but it says here I kept the hour. I’ll let you have today’s if you give me the kitchen back.');
    await d.say(host, 'I’ll throw in the little pan. I’m keeping the good one.');
    w.flag('joe-home');
  } else if (hour.id === 'all-hour') {
    await d.say(null, 'Twelve little oyster forks laid down five minutes apart. It’s the first time you’ve ever heard an hour go by.');
  } else if (hour.id === 'heat-hour') {
    await d.say(host, 'I knew that little box would be the death of me.');
  } else {
    await d.say(null, 'Something small and warm slides out from under your sleeve. There’s an hour’s sleep gone.');
    if (w.along('brannoch')) await d.say(as('brannoch'), 'I’ll have the tea ready when you get up.');
  }
  w.flag(hour.id);
  if (w.has('silver-tab')) w.flag('club-paid');
  await d.look({ x: 10, y: 0.7 }, 0.68, { acting: 'thirteen' });
  await d.say(null, 'Joe fits the little key into the face of the clock and turns it. The hands go very slowly past twelve. Beyond the wall, a waterfall dwindles to a trickle.');
  w.flag('glass-key');
  await d.say({ ...JOE, acting: 'last-minute' }, 'Keep it. One turn left. Spend it at the gate or save it for the ride.');
  w.did('The Annuity Club put half the river between courses. Joe gave you one last turn of the key.');
};
