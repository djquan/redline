import { nightRegister, registrar } from './night-register';
import { welcome } from './welcome';
import type { Chapter, Director, Speaker } from './director';
import { JOE } from './long-table';
import { ALBA, CITY_ACT, here } from './number-six';
import { TRAVELLER, WORKER, as, only } from './people';
import type { World } from './world';

export const KAVI: Required<Speaker> = {
  name: 'Kavi Dayal', look: { ...WORKER, skin: '#965032', hair: '#a59a86', cloth: '#225453', accent: '#ffc052', features: ['driver-jacket', 'beard'] },
};
export const LUZ: Required<Speaker> = {
  name: 'Luz', look: { ...TRAVELLER, skin: '#c0734e', cloth: '#6d3d99', accent: '#ffb450', features: ['red-sneakers', 'post-coat'] },
};
function atMarket() {
  return [here(ALBA, 'alba', 17, 4, 15, 6), here(KAVI, 'kavi', 8, 3, 7, 6),
    here(LUZ, 'luz', 3, 5, 5, 7), here(JOE, 'joe', 13, 10, registrar.at.x, registrar.at.y)] as const;
}

async function bill(d: Director, w: World) {
  const counter = { x: 13, y: 10 };
  await d.look(counter, 0.78, { acting: 'joe-looks-up' });
  await d.say(JOE, 'Joe Thursday, Annuity Club. They let me out to collect your dinner bill. If anyone asks, you were very hard to find.');
  await d.look(counter, 0.55, { acting: { supperBill: w.you.name, paid: false } });
  await d.say(null, 'Joe lays a knife and fork on either side of your signature.');
  const settle = await d.choose({ ...JOE, acting: 'joe-looks-up' }, 'One dinner, twelve places. Eighteen silver, or you can work it off on the lunch shift.', [
    ...only(w.tale.silver >= 18, { id: 'settle', text: 'Pay the bill.', why: '18 silver' }),
    { id: 'apron', text: 'Pass me an apron.', why: 'Serve lunch at the shelter' },
    ...only(w.has('orange-bill'), { id: 'offset', text: 'Take it off the heat bill.', why: 'The club still owes the hospital' }),
  ]);
  if (settle.id === 'settle') {
    w.earn(-18);
    await d.look(counter, 0.55, { acting: { supperBill: w.you.name, paid: true } });
    await d.say(null, 'He counts it twice. Then he slides across your change. A single slice of cold potato.');
  } else if (settle.id === 'offset') {
    await d.say(JOE, 'Ah. You’re the one who ticked the little box.');
    w.flag('club-offset');
  } else {
    await d.say(null, 'You work the soup kettle. Joe takes the bread. The line goes around the market twice.');
    await d.say(JOE, 'I gave them my kitchen. I’d like to tell the hearing how that went, if you’ll have me.');
    w.flag('soup-witness');
  }
  w.flag('club-paid');
  w.did('Your dinner at the Annuity Club is paid in full.');
}

async function sortCases(d: Director, w: World) {
  await d.say(null, 'Seven purr. Six clink. Three left. Joe has one space on the medicine cart.');
  const pick = await d.choose({ ...JOE, acting: { luggage: 'sort' } }, 'Which one goes on the cart?', [
    { id: 'case-hum', text: 'Left · It hums when I rub it.' },
    { id: 'case-clink', text: 'Middle · Glass taps against glass.' },
    { id: 'case-paw', text: 'Right · It’s stealing the chalk.' },
  ]);
  const medicine = pick.id === 'case-clink', paw = pick.id === 'case-paw';
  await d.look({ x: 13, y: 10 }, 0.7, { acting: { luggage: medicine ? 'tonic' : paw ? 'paw' : 'sleeve' } });
  if (medicine) {
    w.flag('tonic');
    await d.say(null, 'Between the bottles, a note. “Missing a shoe? Tap a spoon on a cup. Tonic will bring it back.” You try it. A small orange head pops out of the case on the left.');
  } else {
    await d.say(null, paw ? 'A paw comes out, draws a short white line on your wrist and takes the chalk back. Joe loads the middle case.'
      : 'The hum travels up your sleeve. It settles in the crook of your elbow. Joe loads the middle case.');
  }
  await d.say(null, 'Nine cats. Seven cases of medicine. At the foot of the hill, a nurse whistles. All nine cats fall in behind her.');
  await d.say(JOE, 'Well, most of it’s medicine if you count the bottles.');
  if (medicine) w.did('Tonic, the clinic’s orange cat, brings back missing shoes when you tap a spoon on a cup.');
}

async function luggage(d: Director, w: World) {
  const cook = { ...JOE, acting: 'clinic-queue' as const };
  await d.say(cook, 'The clinic’s at the top of that hill. I’ve got sixteen suitcases to get up there and one little cart.');
  if (w.has('lost-truck')) await d.say(cook, 'We were expecting a truck. A woman brought us the steering wheel.');
  else if (w.has('green-bench-gone')) await d.say(cook, 'We were going to rest the cases on a bench. Would you believe somebody’s taken it?');
  else await d.say(cook, 'By the time the truck gets back they’ll be out of medicine up there.');
  const sign = welcome(w.tale);
  const lift = await d.choose(cook, 'Half the cases say MEDICINE. One of those just scratched me.', [
    ...only(w.along('brannoch'), { id: 'triage', text: 'Brannoch, what needs to get there first?' }),
    ...only(w.has('green-library'), { id: 'roots', text: 'Lend the suitcases your cutting. Tell them which way to walk.' }),
    ...only(!!sign, { id: 'case-chain', text: 'Chalk the sign on a case. Ask the neighbors to pass it up the hill.', why: 'The sign from Number Six' }),
    { id: 'carry', text: 'Get a case under each arm and start walking.', check: { skill: 'athletics', dc: 20 } },
    { id: 'sort', text: 'Sort the cases. Listen for purring.' },
  ]);
  if (lift.id === 'triage') {
    await d.say(as('brannoch'), 'Bottles first. Give me the ones that clink. Set the others down and stand well back when you open them.');
    w.regard('brannoch', 1);
  } else if (lift.id === 'roots') {
    await d.look({ x: 13, y: 10 }, 0.7, { acting: { luggage: 'march' } });
    await d.say(null, 'Sixteen suitcases go marching up the hill in order of size. Every so often one stops to hiss at a dog.');
  } else if (lift.id === 'case-chain' && sign) {
    w.flag('case-chain');
    await d.look({ x: 13, y: 10 }, 0.7, { acting: { luggage: 'sign', symbol: sign.symbol } });
    await d.say(null, 'At the first door, a woman studies the ' + sign.symbol + '. She picks up the case and knocks next door. By the fifth house there’s a queue.');
    await d.say(JOE, 'See that little fellow bringing the empty cases back down? He’s got quite a following. Listen to them purr.');
  } else if (lift.id === 'sort') {
    await sortCases(d, w);
  } else if (!lift.passed) {
    await d.say(null, 'At the top of the hill, a long zip gives way. Joe has to climb a sycamore to fetch the last of them.');
  } else await d.say(null, 'On the last trip Joe jumps in the cart and you bring him up the hill too.');
  w.flag('clinic-load');
  w.earn(8);
  await d.say(JOE, 'Eight silver from the clinic. And I’ll put your name on the list for a bed. You look as if you could use one.');
  w.did('The clinic received its medicines. Joe put your name down for a bed.');
}

export const UNION_MARKET: Chapter = {
  id: 'union-market', title: 'The Day Shelter', place: CITY_ACT,
  lead: w => w.has('clinic-load') ? 'Go to the red pylon and read the jobs board.' : 'Talk to the people at the market, then read the jobs board by the red pylon.',
  async play(d, w) {
    await d.scene('market', 'day');
    const [alba, kavi, luz, joe] = atMarket();
    await d.crowd([alba, kavi, luz, joe, registrar]);
    await d.look({ x: 10.5, y: 4 }, 1.54);
    await d.say(null, 'Union Market. Three fruit stalls still open. Across the aisle, somebody’s set up a bedroom.');
    await d.look({ x: 15, y: 10.4 }, 0.76, { acting: 'bed-list' });
    await d.say(null, '“Six Plover Street. Anyone in from Number Six?” By the camp beds a woman ticks off addresses as Joe calls them out.');
    if (w.has('joe-dinner')) {
      await d.look(joe.at, 0.78, { acting: 'joe-looks-up' });
      await d.say(JOE, 'My coat was still on the peg at the union hall. Eight years, and somebody kept my place. Even the mint in the pocket.',
        'I’ve still got my copy of the deed. If anyone asks you how the club gets its houses, I’ll stand up and tell them.');
      w.flag('soup-witness');
      w.did('Joe Thursday has his old job back. He offered to be your witness against the club.');
    } else if (w.has('silver-left') || w.has('silver-broken') || w.has('silver-twelve')) {
      await d.look(joe.at, 0.78, { acting: 'joe-looks-up' });
      await d.say(JOE, w.has('silver-left') ? 'Remember the waiter at the club? I took Mr. Bell’s chair when he left. Had my supper, put on my coat and came straight here.'
        : w.has('silver-broken') ? 'Joe Thursday. I was the waiter at the club. When you broke the clock I told the manager my shift was over.'
        : 'Remember the waiter at the club? One of the gentlemen walked me all the way here. Turned out we used to live on the same street.');
    }
    if (w.has('silver-tab') && !w.has('club-paid')) await bill(d, w);
    for (;;) {
      const where = await d.roam([
        { id: 'vidal', at: alba.at, actor: alba.id, label: 'Alba · Transit Authority', height: 3.2, done: w.has('heard-alba') },
        { id: 'dayal', at: kavi.at, actor: kavi.id, label: 'Kavi · Free Platforms', height: 3, done: w.has('heard-kavi') },
        { id: 'unclaimed', at: luz.at, actor: luz.id, label: 'Luz · The Unclaimed', height: 3, done: w.has('heard-luz') },
        { id: 'cases', at: joe.at, actor: joe.id, label: 'Joe needs a hand', height: 3, done: w.has('clinic-load') },
        { id: 'night-register', at: registrar.at, actor: registrar.id, label: 'Linnet · One bed short', height: 3.8,
          done: w.has('bunks-ready'), gatherAt: [{ x: 15, y: 10 }, { x: 13, y: 9 }, { x: 16, y: 8 }, { x: 17, y: 8 }] },
        { id: 'shift', at: { x: 9, y: 9 }, label: 'Read the jobs board', height: 4.5, purpose: 'lead',
          gatherAt: [{ x: 10, y: 9 }, { x: 9, y: 10 }, { x: 11, y: 9 }, { x: 8, y: 10 }] },
      ]);
      if (where === 'shift') break;
      if (where === 'vidal') {
        w.flag('heard-alba');
        await d.say(ALBA, w.has('back-stair') ? 'You disappeared on me. The little girl get home all right?'
          : w.has('knows-shelter') ? 'Found a pillow. Two towels in a grocery bag. Best four hours I’ve had all month.'
          : 'Got four hours on that cot. First time this month. Slept right through the fish delivery.');
        await d.say({ ...ALBA, acting: { shiftLead: 'alba' } }, 'To get the whole train up, we have to move thirty families. I found thirty empty flats above the laundry on Eighth.');
        await d.say(ALBA, 'I’ve got a warrant. The washing machine’s got the keys. Last I saw of it, it was going through a wall.');
      } else if (where === 'dayal') {
        w.flag('heard-kavi');
        await d.say(KAVI, w.has('pledge-houses') ? 'Sylvie’s back on the list? Good. We’ll need somebody with a steady hand. And somebody who likes heights.'
          : 'Trying to save Plover Street? We need somebody with a steady hand. And somebody who likes heights.');
        await d.say({ ...KAVI, acting: { shiftLead: 'kavi' } }, 'Free Platforms. Drivers, mostly. We laid a track across the roofs after the flood. I drove the first trolley over.');
        await d.say(KAVI, 'If we can send a loaded trolley across, the train can go right over Plover Street. My hands shake now. I could use yours.');
      } else if (where === 'unclaimed') {
        w.flag('heard-luz');
        await d.say(LUZ, w.has('pledge-count') ? 'Sylvie sent you? Good. I need another pair of ears. I take messages for the Unclaimed. We’re the ones they miss when they count.'
          : 'I take messages for the Unclaimed. We’re the ones they miss when they count. Plenty of us on that train.');
        await d.say({ ...LUZ, acting: { shiftLead: 'luz' } }, 'A woman calls me from the third car every day. A year now. I sleep with my hand on the phone and I still only get the last word. “Please.”');
        if (w.has('clock-read')) await d.say(LUZ, 'A clock that prints names? There should be a hole for a telephone jack. Little round one in the back.');
      } else if (where === 'night-register') await nightRegister(d, w);
      else await luggage(d, w);
    }
    await d.look({ x: 9, y: 9 }, 0.78, { acting: { shiftBoard: null } });
    await d.say(null, 'The board lists three jobs. Clear the laundry with Alba. Test the rooftop track with Kavi. Call the train with Luz.');
    await d.say(null, 'You have time for two jobs. Each one puts a rescue plan on tonight’s ballot. The third plan won’t make it to the vote.');
    w.did('Two shifts before the hearing. Choose which two groups to help.');
  },
};
