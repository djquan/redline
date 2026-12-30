import type { Cast } from '../rules/monster';
import type { Chapter, Chosen, Director, Speaker } from './director';
import { giveMorning } from './mornings';
import { WORKER, as, only } from './people';
import { handsUp, workers } from './relief-shift';
import type { World } from './world';

export const VERA: Required<Speaker> = {
  name: 'Vera Noon', look: { ...WORKER, hair: '#331b12', cloth: '#853b18', accent: '#fbda8d', features: ['hard-hat', 'harness'] },
};

async function examine(d: Director, w: World, pick: string) {
  if (pick === 'ledger') {
    w.flag('orange-ledger');
    await d.look({ x: 18, y: 5 }, 0.65, { acting: 'noon-card' });
    await d.say(null, 'Vera Noon punched in on Monday at six. At ten she fed the first four hours into the furnace. At ten past she asked if she was late.');
    await d.say(VERA, 'Four hours. Well, that explains the blisters.');
  } else {
    w.flag('orange-song');
    await d.look({ x: 9, y: 11 }, 0.65, { acting: { sleeve: 'breakfast' } });
    await d.say(null, 'You drop the needle. A knife scrapes burnt toast over a sink. A woman hums a tune. A much smaller voice comes in half a beat behind.');
    if (w.along('fizzwick')) await d.say(as('fizzwick'), 'Hear how her mum slows down a touch? By the end they’re singing together.');
  }
  await d.look({ x: 9, y: 6 }, 0.78);
}

async function bargain(d: Director, w: World): Promise<Chosen> {
  let keep = false;
  for (;;) {
    const trade = await d.choose(VERA, keep ? 'All right. You keep your morning. What else have we got?' : 'How do we keep the ward warm without burning Ada’s breakfast?', [
      ...only(w.has('punch-green'), { id: 'prunings', text: 'Try Leon’s pear cutting. It’ll grow faster than you can burn it.', why: 'Walking Orchard' }),
      ...only(w.has('orange-ledger'), { id: 'strike', text: 'Show the crew their cards. Shut this line down together.', why: 'The hospital has an emergency boiler' }),
      ...only(w.has('punch-silver'), { id: 'wine', text: 'Send the heat bill to the Long Table.', why: 'You have the club’s account number' }),
      { id: 'furnace', text: 'Turn the belt around. I’ll hold off the stokers.', why: 'Fight until both signals are lit and the belt stops' },
      { id: 'tune', text: 'Give them a new morning. Sing one into the microphone.', check: { skill: 'performance', dc: w.has('orange-song') ? 15 : 20 } },
      ...only(!keep, { id: 'memory', text: 'What would I lose if I gave you my morning?', why: 'Decide after you remember' }),
      ...only(!w.has('orange-song'), { id: 'hear-breakfast', text: '“Let me hear Ada’s breakfast first.”', why: 'Play the sleeve' }),
      ...only(!w.has('orange-ledger'), { id: 'check-hours', text: '“What do you get paid for this?”', why: 'Read the time cards' }),
    ]);
    if (trade.id === 'hear-breakfast') await examine(d, w, 'dial');
    else if (trade.id === 'check-hours') await examine(d, w, 'ledger');
    else if (trade.id === 'memory') {
      if (await giveMorning(d, w, VERA)) return trade;
      keep = true;
    } else return trade;
  }
}

export const ORANGE: Chapter['play'] = async (d, w) => {
  await d.scene('kiln');
  const foreman = { ...VERA, id: 'extra-vera' as const, at: { x: 9, y: 6 }, facing: { x: 6, y: 8 } };
  await d.crowd([{ ...foreman, at: { x: 16, y: 2 } }, ...workers('on-duty')]);
  await d.look({ x: 10.6, y: 3.8 }, 1.12, { line: 2, at: { x: 15.6, y: 0.65 }, wide: 0.58, insert: { line: 2, shot: 'dog-record' } });
  await d.say(null, 'Orange Line. The Memory Works.', 'A record curls in the heat of Furnace No. 3. For a second you remember the weight of a dog’s head on your knee. You’ve never met that dog.');
  await d.look({ x: 16, y: 2 }, 0.42, { acting: 'veras-shift' });
  await d.say(VERA, 'Don’t whistle. He won’t come. That’s somebody else’s dog. We press memories onto records here. Burn one and the owner forgets.');
  await d.look({ x: 12, y: 4 }, 1.06);
  await d.walk(foreman.id, [foreman.at]);
  const pick = await d.roam([
    { id: 'ledger', label: 'Read the time cards', at: { x: 18, y: 5 }, height: 2.8 },
    { id: 'dial', label: 'Play a sleeve', at: { x: 9, y: 11 }, footprint: [8, 9, 10, 11].map(x => ({ x, y: 11 })), purpose: 'lead' },
  ]);
  await examine(d, w, pick);
  await d.say(VERA, 'Ada’s breakfast is next on the belt. Her mum singing over the toast. Burn that record and I can heat the children’s ward for six minutes.',
    'That’s how long it takes to light the spare boiler. I could use your first morning in Washington instead. They tell me you won’t miss it.');
  const trade = await bargain(d, w);
  if (trade.id === 'furnace' || trade.passed === false) {
    if (trade.passed === false) await d.say(VERA, 'That got us a minute. Do you know a longer one? Oh hell, here come the stokers.');
    await d.say(VERA, 'Light both signals. First one runs the belt backwards for two rounds. Second one opens the chute. I’ll get the boiler lit.');
    await d.say(VERA, 'There are two blue records in with the coal. If you can spare someone, have them stand beside one when the round ends. They can catch it on the way past.');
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
    await d.crowd([foreman, ...workers('break')]);
    await d.look({ x: 11.2, y: 5.4 }, 1.03);
    w.flag('orange-reversed');
    await d.say(null, 'A whole shift pours back into the day crew at once. One man runs for a bus that left in February.');
    if (result.records?.includes('whistle')) {
      w.flag('blue-whistle');
      await d.look(foreman.at, 0.75, { acting: { sleeve: 'whistle' } });
      await d.say(null, 'You wipe the coal off a blue record. COME HOME, CLANCY. Two short whistles and a long one. Something metal running up the stairs.');
      w.did('You saved the sound of somebody calling Clancy home.');
    }
    if (result.records?.includes('waltz')) {
      w.flag('blue-waltz');
      await d.look(foreman.at, 0.75, { acting: { sleeve: 'waltz' } });
      await d.say(null, 'The label says FIRST DANCE. Vera holds the record up to the light. There’s a deep scratch just before the end.');
      await d.say(VERA, 'That’s where Imogen took her shoes off. She was a head taller than me and I wanted to see what color her eyes were.');
      await d.say(VERA, 'Keep it for me, will you? I’ve put it in the fire once already.');
      w.did('Vera trusted you to keep her first dance safe.');
    }
  } else if (trade.id === 'strike') {
    w.flag('orange-union');
    w.judged({ maren: 1 });
    await d.say(VERA, 'Spare boiler’s three flights down. I’ll need a runner and two decent backs. Anybody remember where we keep the coal?');
    await handsUp(d, w, foreman);
  } else if (trade.id === 'wine') {
    w.flag('orange-bill');
    await d.say(VERA, 'Oh, that’s lovely. Look at the little box. “Would you like to make this a recurring payment?”');
  } else if (trade.id !== 'memory') {
    w.flag('orange-renewed');
    await d.say(null, trade.id === 'prunings' ? 'One twig takes root in the ash drawer. By the time Vera closes it, the other end is flowering over the chimney.'
      : 'On the third verse the windows of the hospital across the tracks begin to steam. Vera writes down the words.');
  }
  await d.say({ ...VERA, acting: 'breakfast-sleeve' }, 'Feel that pipe. Warm all the way to the ward. Here’s Ada’s breakfast. Wait, there’s a bit stuck inside the sleeve.');
  await d.look(foreman.at, 0.48, { acting: 'last-crumb' });
  await d.say(null, 'She taps a crumb into your hand. You remember how it feels to be carried up a flight of stairs pretending to be asleep.');
  w.did(w.has('orange-forgot') ? 'You paid for Ada’s breakfast with your first morning in Washington.' : 'You brought the sound of a kitchen back from Furnace No. 3.');
};
