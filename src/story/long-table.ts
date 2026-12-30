import { bellCase, theCase } from './paper-birds';
import type { Cast } from '../rules/monster';
import type { Bystander, Chapter, Director, Speaker } from './director';
import { TRAVELLER, chorus, only } from './people';
import type { World } from './world';

export const NILES: Required<Speaker> = {
  name: 'Niles Bell', look: { ...TRAVELLER, hair: '#e3ded3', cloth: '#35324c', accent: '#d2cbd4', features: ['tie', 'glasses'] },
};

export const JOE: Required<Speaker> = {
  name: 'Joe Thursday', look: { ...TRAVELLER, cloth: '#a43727', accent: '#efaa42', hair: '#695148', features: ['cook-hat', 'glasses', 'kettle-apron'] },
};

const NILES_SEAT = { x: 12, y: 3 };
const up = { ...NILES, id: 'extra-niles', at: { x: 8, y: 6 }, facing: { x: 5, y: 8 } };
const waiter = { ...JOE, id: 'extra-joe' as const, at: { x: 13, y: 6 }, facing: { x: 10, y: 8 } };
const place = { x: 12, y: 8 };
const coats = ['#4b4369', '#15525c', '#96273b', '#555529', '#4c3155', '#2f4664', '#934834', '#8a4572', '#3a6448', '#4c2440'];
const skin = ['#a46440', '#edb587', '#763f27', '#b0754e'];
const hair = ['#d6d4bc', '#532c21', '#9298a0', '#353037', '#eee2cd'];

function diningRoom(served = false) {
  const seats: Bystander[] = [];
  let i = 0;
  for (const y of [4, 9]) for (const x of [8, 11, 14]) for (const side of [1, -1]) {
    const at = { x: side === 1 ? x : x + 1, y: y + side };
    const chair = { at, facing: { x: at.x, y }, seated: 'bench' as const };
    if (at.x === NILES_SEAT.x && at.y === NILES_SEAT.y) seats.push({ ...up, ...chair, facing: { x: 13, y: 5 } });
    else if (at.x === place.x && at.y === place.y) seats.push(served ? { ...waiter, ...chair } : waiter);
    else {
      seats.push({ ...chair, id: 'extra-diner-' + i, look: {
        ...TRAVELLER, cloth: coats[i]!, skin: skin[i % skin.length]!, hair: hair[i % hair.length]!,
        features: i % 3 === 0 ? ['tie', 'glasses'] : i % 3 === 1 ? ['mantle'] : ['beard', 'tie'],
      } });
      i++;
    }
  }
  return seats;
}

async function supper(d: Director, w: World) {
  await d.say(NILES, 'The silver cover over there rattles just before the clock strikes. Then the soup comes round again.');
  const book = { x: 5, y: 4 }, dish = { x: 5, y: 9 };
  const checked = new Set<string>();
  for (;;) {
    await d.look({ x: 9, y: 7 }, 1.58);
    const stop = await d.roam([
      { id: 'clerk-book', label: 'Order book', at: book, height: 2.6, done: checked.has('clerk-book') },
      { id: 'empty-cover', label: 'Empty chair', at: place, height: 2.2, done: checked.has('empty-cover'),
        gatherAt: [{ x: 11, y: 7 }, { x: 10, y: 7 }, { x: 10, y: 8 }, { x: 11, y: 6 }] },
      { id: 'waiter', label: 'The waiter', actor: waiter.id, at: waiter.at, done: checked.has('waiter') },
      { id: 'bell-case', label: 'Niles’s case', at: bellCase, height: 2.3, done: checked.has('bell-case'),
        gatherAt: [{ x: 11, y: 11 }, { x: 12, y: 11 }, { x: 10, y: 11 }, { x: 12, y: 12 }] },
      { id: 'serve-last', label: 'Serve supper', at: dish, height: 3.3, purpose: 'lead',
        gatherAt: [{ x: 5, y: 8 }, { x: 6, y: 8 }, { x: 4, y: 9 }, { x: 4, y: 8 }] },
    ]);
    checked.add(stop);
    if (stop === 'bell-case') {
      await theCase(d, w, NILES);
    } else if (stop === 'clerk-book') {
      await d.look(book, 0.57);
      await d.say(null, 'Christmas dinner. Twelve paid. Eleven served. A line from the kitchen runs down the margin of every page.',
        'If any guest is still waiting at midnight, serve dinner again. With the compliments of the house.');
    } else if (stop === 'empty-cover') {
      await d.look(place, 0.6, { acting: 'empty-setting' });
      await d.say(null, 'J. THURSDAY. A paper hat, still folded. Somebody has wiped the dust off the seat every day.');
    } else if (stop === 'waiter') {
      await d.look(waiter.at, 0.56);
      await d.say(JOE, 'Joe Thursday. Sorry about the wait. We were a man short the night I signed my kitchen over. I offered to do one shift.',
        'At midnight I can take my apron off and have my supper. Here, let me get that for you.');
    } else {
      await d.look(dish, 0.67);
      await d.showObject('last-plate', false);
      await d.showObject('club-potato', true);
      const last = await d.choose(null, 'The cover rattles. Underneath, a jacket potato split down the middle. The butter is just starting to run.', [
        { id: 'serve-niles', text: 'Give Niles his potato.' },
        { id: 'serve-clock', text: 'Put it under the clock. Compliments of the house.' },
        { id: 'serve-joe', text: 'Pull out the empty chair for the waiter.' },
      ]);
      await d.showObject('club-potato', false);
      if (last.id === 'serve-joe') break;
      if (last.id === 'serve-clock') {
        await d.look({ x: 10, y: 0.7 }, 0.61, { acting: 'peel' });
        await d.say(null, 'The minute hand peels it in one long strip.');
      } else {
        await d.say({ ...NILES, acting: 'salt-please' }, 'How very kind. Could I have a bit of salt?');
      }
      await d.showObject('last-plate', true);
      await d.look(waiter.at, 0.77, { acting: 'twelfth-bowl' });
      await d.say(null, 'Eleven served. The soup comes round again. Joe sets down eleven bowls. He stands in the aisle with the twelfth, looking for somewhere to put it.');
    }
  }
  await d.look({ x: 11, y: 8 }, 1.05);
  await d.walk(waiter.id, [{ x: 12, y: 7 }, place]);
  await d.showObject('joe-place', false);
  await d.showObject('joe-supper', true);
  await d.crowd(diningRoom(true));
  await d.look(place, 0.68);
  await d.say(JOE, 'I’ll just get you a fork.');
  await d.say(NILES, 'Joe. That one’s yours.');
  await d.look(place, 0.5, { acting: 'joes-fork' });
  await d.say(null, 'Joe sits with both hands round the potato. For a minute the loudest sound in the room is twelve forks on china.');
  await d.say({ ...JOE, acting: 'still-hot' }, 'It’s still hot.');
  w.flag('joe-dinner');
  w.flag('silver-twelve');
  w.did('You served the twelfth dinner to Joe Thursday. All twelve guests can go home.');
}

export const SILVER: Chapter['play'] = async (d, w) => {
  await d.scene('annuity');
  const diners = diningRoom();
  await d.crowd(diners);
  await d.look({ x: 9.5, y: 6.2 }, 1.45, { line: 2, at: { x: 10, y: 0 }, wide: 0.69 });
  await d.say(null, 'Silver Line. The Long Table.', 'Eleven plates of roast duck going cold. Everyone’s waiting for the clock to strike.');
  await d.look(NILES_SEAT, 0.46);
  await d.say(NILES, 'I do hope you’re the new cook. We used to get potatoes.');
  const seat = await d.choose(NILES, 'Niles Bell. I have a standing reservation. May I see your ticket?', [
    { id: 'family', text: 'I know a girl called Ada Bell.' },
    { id: 'menu', text: 'Turn over the menu.' },
    ...only(w.has('orange-song'), { id: 'hum', text: 'Hum the song from the kitchen.', why: 'You played Ada’s record' }),
  ]);
  if (seat.id === 'menu') {
    w.flag('silver-menu');
    await d.look(NILES_SEAT, 0.46, { acting: 'club-menu' });
    await d.say(null, 'Ada’s address is on the menu. “One year of life in exchange for 6 Plover Street.” In the small print, “Leave before dessert and the house reverts to the tenants.”');
  } else if (seat.id === 'hum') {
    await d.say(null, 'Niles joins in on the last verse. Half a beat late. Then he sees the address on Ada’s ticket.');
    w.flag('silver-hum');
  }
  await d.say(NILES, seat.id === 'family' ? 'You know my granddaughter? I used to do the washing up with Ada in one arm. Lost a few plates that way.'
    : seat.id === 'menu' ? 'I never turned it over. Same soup every year. That ticket of yours … did my granddaughter Ada give it to you?'
      : 'Six Plover Street. Is that where you got that ticket? From my granddaughter Ada?',
    'Ada was six weeks old. My doctor gave me three weeks to live. I gave the club our house for one more year of life. I wanted to see her walk.');
  if (w.has('punch-green')) {
    await d.look(NILES_SEAT, 0.46, { acting: 'measure-ada' });
    await d.say(null, 'You unfold the rubbing from the orchard. “Tall enough to see out.” Niles holds a hand level with his chest. “She comes up to here?”');
  }
  await chorus(d, w, {
    pip: 'One year. Did they say where you had to spend it?',
    maren: 'How long have you been sitting here, sir?',
  }, 1);
  await d.say(NILES, 'Eight years have gone by outside. In here it’s my hundred and fourteenth Christmas. At midnight the clock goes back and they bring the soup round again.');
  const bill = await d.choose(NILES, 'I can go home when dinner’s over. How do I get to the end of it?', [
    ...only(w.has('silver-menu') || w.has('ada-receipt'), { id: 'walk', text: 'Walk out before dessert. The house goes back to your family.', why: w.has('silver-menu') ? 'The small print' : 'Ada’s rent receipt' }),
    ...only(w.has('silver-hum') || w.has('punch-green'), { id: 'birthday', text: 'Ask him to come home for Ada’s next birthday.', why: 'He remembers what he came here for' }),
    { id: 'last-order', text: '“Let me find out why they keep serving.”', why: 'Explore the dining room · No fight' },
    { id: 'pooled', text: 'Get all twelve guests to leave at once.', check: { skill: 'diplomacy', dc: 19 }, why: 'The staff will fight if the guests refuse' },
    { id: 'chimes', text: 'Break the clock that keeps bringing dinner back.', why: 'Fight the house staff' },
    { id: 'transfer', text: 'Put the next dinner on my tab. Give Ada back her house.', why: '18 silver or work it off in the city' },
  ]);
  if (bill.id === 'last-order') {
    await supper(d, w);
  } else if (bill.id === 'chimes' || bill.passed === false) {
    if (bill.passed === false) await d.say(null, 'Three of the diners reach for their coats. The clock strikes once. The doors lock.');
    await d.say(NILES, 'The Mainspring keeps it running. Take him down and we’re free. There’s bone under all that brass. Have you got a hammer?',
      'I’ll get the others clear. Ladies and gentlemen, the smoking room is this way.');
    await d.crowd([]);
    const staff: Cast[] = [
      { id: 'skeletal-champion', name: 'The Mainspring', hp: 29, easeBy: [2, 1], feats: ['reactive-strike'] },
      { id: 'archer-sentry', name: 'Minute Hand', hp: 14 }, { id: 'cultist', name: 'Hour Hand', hp: 14, round: 2 },
    ];
    await d.meet(staff);
    w.afterFight(await d.fight(staff, { kind: 'leader', id: 'foe-0' }));
    await d.crowd([up]);
    w.flag('silver-broken');
    await d.say(null, 'The minute hand shivers forward. The gravy sets like mortar. From the smoking room comes a tremendous sneeze.');
  } else if (bill.id === 'transfer') {
    w.flag('silver-tab');
    await d.say(null, 'The waiter crosses out “6 Plover Street” and writes “One dinner, twelve places.” Your signature fits the space underneath exactly.');
  } else if (bill.id === 'pooled') {
    w.flag('silver-twelve');
    await d.say(null, 'It takes four votes and a promise about the potatoes. One old gentleman offers the waiter his arm. Niles starts them off down the aisle, two by two.');
  } else {
    w.flag('silver-left');
    await d.say(NILES, 'Will you do me a kindness? Hold the chair while I stand. I seem to have forgotten the order my knees go in.');
  }
  if (!w.has('silver-broken')) {
    const beside = { ...waiter, at: { x: 9, y: 6 }, facing: up.at };
    await d.crowd(w.has('silver-twelve') ? [up, beside] : [up, ...diners.filter(person => person.id !== up.id)]);
  }
  await d.look(up.at, 0.47);
  await d.say(NILES, bill.id === 'birthday' ? 'What do you get a girl for her ninth birthday? I was going to buy her first pair of shoes.'
    : w.has('joe-dinner') ? 'Joe’s going to walk a bit of the way with me. A hundred and fourteen Christmases together and I never asked him where he lived.'
    : 'I’ll go on foot. That gives me a good long while to think of what to say to my daughter.');
  await d.say(null, 'The silver ticket comes back with twelve neat teeth marks and an account number. The name on the deed has changed to Bell.');
  w.did(w.has('silver-tab') ? 'The Annuity Club holds your signature. Niles Bell is walking home.' : 'Niles Bell left the Long Table. Number Six belongs to the Bells again.');
};
