import type { Cast } from '../rules/monster';
import type { Chapter, Speaker } from './director';
import { TRAVELLER, WORKER, as, chorus, only } from './people';

export const VERA: Required<Speaker> = {
  name: 'Vera Noon', look: { ...WORKER, hair: '#331b12', cloth: '#853b18', accent: '#fbda8d', features: ['hard-hat', 'harness'] },
};
export const NILES: Required<Speaker> = {
  name: 'Niles Bell', look: { ...TRAVELLER, hair: '#e3ded3', cloth: '#35324c', accent: '#d2cbd4', features: ['tie', 'glasses'] },
};

export const ORANGE: Chapter['play'] = async (d, w) => {
  await d.scene('kiln');
  const foreman = { ...VERA, id: 'extra-vera', at: { x: 9, y: 6 }, facing: { x: 6, y: 8 } };
  await d.crowd([foreman]);
  await d.look({ x: 9.6, y: 3.8 }, 1.12);
  await d.say(null, 'Orange Line. The Memory Works.', 'A woman in a hard hat is feeding little cardboard sleeves into a furnace. Each time she opens it you remember a different dog.');
  await d.say(VERA, 'Don’t say their names. Half these go back out as lost pets and there’s a deposit on the sleeves.');
  const pick = await d.roam([
    { id: 'ledger', label: 'Read the time cards', at: { x: 18, y: 5 }, height: 2.8 },
    { id: 'dial', label: 'Play a sleeve', at: { x: 9, y: 11 }, footprint: [8, 9, 10, 11].map(x => ({ x, y: 11 })), purpose: 'lead' },
  ]);
  if (pick === 'ledger') {
    w.flag('orange-ledger');
    await d.say(null, 'Vera Noon punched in on Monday at six. At ten she fed the first four hours into the furnace. At ten past she asked if she was late.');
    await d.say(VERA, 'I did wonder about the blisters.');
  } else {
    w.flag('orange-song');
    await d.say(null, 'You drop the needle. A knife scrapes burnt toast over a sink. Through it a woman is singing a wordless little tune. Someone much smaller sings it back, half a beat behind.');
    if (w.along('fizzwick')) await d.say(as('fizzwick'), 'Don’t tell her she’s late. She’s learning the part where her mother comes in.');
  }
  await d.say(VERA, 'Plover Street heats the children’s ward. Pull that breakfast out and I’ve got six minutes to start the spare boiler.',
    'I could trade you for your first morning in this city. Only takes a second. You won’t miss it. I’m told.');
  const trade = await d.choose(VERA, 'What do I put on the belt?', [
    ...only(w.has('punch-green'), { id: 'prunings', text: 'Burn the cuttings. Leon’s trees grow back every six minutes.', why: 'Walking Orchard' }),
    ...only(w.has('orange-ledger'), { id: 'strike', text: 'Show the crew their cards. Shut this line down together.', why: 'The hospital has an emergency boiler' }),
    ...only(w.has('punch-silver'), { id: 'wine', text: 'Send the heat bill to the Long Table.', why: 'You have the club’s account number' }),
    { id: 'furnace', text: 'Turn the belt around. I’ll hold off the stokers.', why: 'Light both signals and survive two turns of the belt' },
    { id: 'tune', text: 'Give them a new morning. Sing one into the microphone.', check: { skill: 'performance', dc: w.has('orange-song') ? 15 : 20 } },
    { id: 'memory', text: 'Take my first morning in Washington.', why: 'Give up the memory for good' },
  ]);
  if (trade.id === 'furnace' || trade.passed === false) {
    if (trade.passed === false) await d.say(VERA, 'That got us a minute. Do you know a longer one? Oh hell, here come the stokers.');
    await d.say(VERA, 'Light both lamps. First one starts the belt going backwards. Takes two turns to get that breakfast out. I’ll go start the spare boiler.');
    await d.say(VERA, 'And look, two blue records got in with the coal. Stand by one when the belt moves and you can catch it. If you’ve got a hand free.');
    await d.crowd([]);
    const stokers: Cast[] = [
      { id: 'zombie-brute', name: 'Clinker' }, { id: 'goblin-pyro', name: 'A spark off the forge' },
      { id: 'skeleton-guard', name: 'Iron Teeth' }, { id: 'skeleton-guard', name: 'Iron Teeth', round: 3 },
    ];
    await d.meet(stokers);
    const result = await d.fight(stokers, {
      kind: 'signal', sites: [{ x: 4, y: 3 }, { x: 17, y: 9 }],
      belt: {
        whistle: [{ x: 11, y: 3 }, { x: 8, y: 3 }],
        waltz: [{ x: 9, y: 9 }, { x: 12, y: 9 }],
      },
    }, 'oil');
    w.afterFight(result);
    await d.crowd([foreman]);
    w.flag('orange-reversed');
    await d.say(null, 'A whole shift pours back into the workers at once. One man puts down his shovel and runs for a bus that left in February.');
    if (result.records?.includes('whistle')) {
      w.flag('blue-whistle');
      await d.say(null, 'You wipe the coal off a blue record. COME HOME, CLANCY. Two short whistles and a long one. Something metal running up the stairs.');
      w.did('You saved the sound of somebody calling Clancy home.');
    }
    if (result.records?.includes('waltz')) {
      w.flag('blue-waltz');
      await d.say(null, 'The label says FIRST DANCE. Vera holds the record up to the light. There’s a deep scratch just before the end.');
      await d.say(VERA, 'That’s where Imogen took her shoes off. She was a head taller than me and I wanted to see what color her eyes were.');
      await d.say(VERA, 'Keep it for me, will you? I’ve put it in the fire once already.');
      w.did('Vera trusted you to keep her first dance safe.');
    }
  } else if (trade.id === 'memory') {
    w.flag('orange-forgot');
    await d.say(null, 'You smell coffee. Cold metal. A train braking.',
      'Vera hands you a little paper sleeve. You can follow the route on the map, but you couldn’t say where the sun came up that morning.');
  } else if (trade.id === 'strike') {
    w.flag('orange-union');
    w.judged({ maren: 1 });
    await d.say(VERA, 'Spare boiler’s three flights down. I’ll need a runner and two decent backs. Anybody remember where we keep the coal?');
    await d.say(null, 'Twenty-three hands go up. The women on the night shift have been hiding the maps in their shoes.');
  } else if (trade.id === 'wine') {
    w.flag('orange-bill');
    await d.say(VERA, 'Oh, that’s lovely. Look at the little box. “Would you like to make this a recurring payment?”');
  } else {
    w.flag('orange-renewed');
    await d.say(null, trade.id === 'prunings' ? 'One twig takes root in the ash drawer. By the time Vera closes it, the other end is flowering over the chimney.'
      : 'On the third verse the windows of the hospital across the tracks begin to steam. Vera writes down the words.');
  }
  await d.say(VERA, 'You can take the whole breakfast. Wait. There’s a bit stuck to the inside. Here you go.');
  await d.say(null, 'She taps a crumb into your hand. You remember how it feels to be carried up a flight of stairs pretending to be asleep.');
  w.did(w.has('orange-forgot') ? 'You paid for Ada’s breakfast with your first morning in Washington.' : 'You brought the sound of a kitchen back from Furnace No. 3.');
};

export const SILVER: Chapter['play'] = async (d, w) => {
  await d.scene('annuity');
  const host = { ...NILES, id: 'extra-niles', at: { x: 10, y: 6 }, facing: { x: 5, y: 8 } };
  const guests = [5, 8, 11, 14].map((x, i) => ({
    id: 'extra-diner-' + i, at: { x, y: 5 }, facing: { x, y: 4 },
    look: { ...TRAVELLER, cloth: ['#403967', '#164353', '#862938', '#334522'][i]!, hair: '#dedad3' },
  }));
  await d.crowd([host, ...guests]);
  await d.look({ x: 10, y: 5.7 }, 1.02);
  await d.say(null, 'Silver Line. The Long Table.', 'A waiter lifts the lid off a tureen. The same duck comes round for the hundred and fourteenth Christmas.');
  await d.say(NILES, 'I do hope you’re the new cook. We used to get potatoes.');
  const seat = await d.choose(NILES, 'Niles Bell. I have a standing reservation.', [
    { id: 'family', text: 'I know a girl called Ada Bell.' },
    { id: 'menu', text: 'Turn over the menu.' },
    ...only(w.has('orange-song'), { id: 'hum', text: 'Hum the song from the kitchen.', why: 'You played Ada’s record' }),
  ]);
  if (seat.id === 'menu') {
    w.flag('silver-menu');
    await d.say(null, 'You read the small print. One year at dinner costs a house in the city. A member who leaves before dessert forfeits all property to the tenants.');
  } else if (seat.id === 'hum') {
    await d.say(null, 'Niles takes the lower part. He gets to the last bar before he realizes he’s doing it.');
    w.flag('silver-hum');
  }
  await d.say(NILES, 'Ada’s my granddaughter. Last time I saw her, she fit between the crook of my elbow and here.',
    'Ada was six weeks old. My doctor gave me three. I signed over the house for one more year with them. It’s been eight years outside. In here we’ve had a hundred and fourteen Christmases.');
  if (w.has('punch-green')) await d.say(null, 'You unfold the rubbing and show him the last pencil mark. He holds a hand level with his chest.');
  await chorus(d, w, {
    pip: 'He must have seen the word “renew”. Nobody puts that in the small print. That’s what they want you to see.',
    maren: 'How many of those years have you spent sitting here, sir?',
  }, 1);
  await d.say(NILES, 'We can check out at the end of dinner. But somebody keeps ordering another course.');
  const bill = await d.choose(NILES, 'How does one get up from a table like this?', [
    ...only(w.has('silver-menu') || w.has('ada-receipt'), { id: 'walk', text: 'Before dessert. Leave the deed on the table.', why: 'You know the terms of the lease' }),
    ...only(w.has('silver-hum') || w.has('punch-green'), { id: 'birthday', text: 'Ask him to come home for Ada’s next birthday.', why: 'He remembers what he came here for' }),
    { id: 'pooled', text: 'Get all twelve guests to leave at once.', check: { skill: 'diplomacy', dc: 19 } },
    { id: 'chimes', text: 'Break the clock that keeps bringing dinner back.', why: 'Fight the house staff' },
    { id: 'transfer', text: 'Put the next dinner on my tab. Give Ada back her house.', why: 'The club will collect in the city' },
  ]);
  if (bill.id === 'chimes' || bill.passed === false) {
    await d.say(NILES, 'You’ll want the brass fellow with the key. I’ll get the others clear. Ladies and gentlemen, the smoking room is this way.');
    await d.crowd([]);
    const staff: Cast[] = [
      { id: 'skeletal-champion', name: 'The Mainspring', hp: 29, easeBy: [2, 1], feats: ['reactive-strike'] },
      { id: 'archer-sentry', name: 'Minute Hand', hp: 14 }, { id: 'cultist', name: 'Hour Hand', hp: 14, round: 2 },
    ];
    await d.meet(staff);
    w.afterFight(await d.fight(staff, { kind: 'leader', id: 'foe-0' }));
    await d.crowd([host]);
    w.flag('silver-broken');
    await d.say(null, 'The minute hand shivers forward. The gravy sets like mortar. All along the table people begin to sneeze.');
  } else if (bill.id === 'transfer') {
    w.flag('silver-tab');
    await d.say(null, 'There’s a blank next to the price. Your signature fits it exactly.');
  } else if (bill.id === 'pooled') {
    w.flag('silver-twelve');
    await d.say(null, 'It takes four votes and a promise about the potatoes. Then, for the first time in a hundred years, twelve chairs scrape back together.');
  } else {
    w.flag('silver-left');
    await d.say(NILES, 'Will you do me a kindness? Hold the chair while I stand. I seem to have forgotten the order my knees go in.');
  }
  await d.say(NILES, 'I’ll walk. A bit of air will do me good. Thank you for asking.');
  await d.say(null, 'The silver ticket comes back with twelve neat teeth marks and an account number. The name on the deed has changed to Bell.');
  w.did(w.has('silver-tab') ? 'The Annuity Club holds your signature. Niles Bell is walking home.' : 'Niles Bell left the Long Table. Number Six belongs to the Bells again.');
};
