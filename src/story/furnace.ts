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
    await d.say(VERA, 'I did wonder about the blisters.');
  } else {
    w.flag('orange-song');
    await d.look({ x: 9, y: 11 }, 0.65, { acting: { sleeve: 'breakfast' } });
    await d.say(null, 'You drop the needle. A knife scrapes burnt toast over a sink. Through it a woman is singing a wordless little tune. Someone much smaller sings it back, half a beat behind.');
    if (w.along('fizzwick')) await d.say(as('fizzwick'), 'Don’t tell her she’s late. She’s learning the part where her mother comes in.');
  }
  await d.look({ x: 9, y: 6 }, 0.78);
}

async function bargain(d: Director, w: World): Promise<Chosen> {
  let keep = false;
  for (;;) {
    const trade = await d.choose(VERA, 'What do I put on the belt?', [
      ...only(w.has('punch-green'), { id: 'prunings', text: 'Burn the cuttings. Leon’s trees grow back every six minutes.', why: 'Walking Orchard' }),
      ...only(w.has('orange-ledger'), { id: 'strike', text: 'Show the crew their cards. Shut this line down together.', why: 'The hospital has an emergency boiler' }),
      ...only(w.has('punch-silver'), { id: 'wine', text: 'Send the heat bill to the Long Table.', why: 'You have the club’s account number' }),
      { id: 'furnace', text: 'Turn the belt around. I’ll hold off the stokers.', why: 'Light both signals and survive two turns of the belt' },
      { id: 'tune', text: 'Give them a new morning. Sing one into the microphone.', check: { skill: 'performance', dc: w.has('orange-song') ? 15 : 20 } },
      ...only(!keep, { id: 'memory', text: 'Take my first morning in Washington.', why: 'Choose the memory before you commit' }),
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
  const foreman = { ...VERA, id: 'extra-vera', at: { x: 9, y: 6 }, facing: { x: 6, y: 8 } };
  await d.crowd([foreman, ...workers('on-duty')]);
  await d.look({ x: 9.6, y: 3.8 }, 1.12);
  await d.say(null, 'Orange Line. The Memory Works.', 'A woman in a hard hat is feeding little cardboard sleeves into a furnace. Each time she opens it you remember a different dog.');
  await d.say(VERA, 'Don’t say their names. Half these go back out as lost pets and there’s a deposit on the sleeves.');
  const pick = await d.roam([
    { id: 'ledger', label: 'Read the time cards', at: { x: 18, y: 5 }, height: 2.8 },
    { id: 'dial', label: 'Play a sleeve', at: { x: 9, y: 11 }, footprint: [8, 9, 10, 11].map(x => ({ x, y: 11 })), purpose: 'lead' },
  ]);
  await examine(d, w, pick);
  await d.say(VERA, 'Plover Street heats the children’s ward. Pull that breakfast out and I’ve got six minutes to start the spare boiler.',
    'I could trade you for your first morning in this city. Only takes a second. You won’t miss it. I’m told.');
  const trade = await bargain(d, w);
  if (trade.id === 'furnace' || trade.passed === false) {
    if (trade.passed === false) await d.say(VERA, 'That got us a minute. Do you know a longer one? Oh hell, here come the stokers.');
    await d.say(VERA, 'Light both lamps. First one starts the belt going backwards. Takes two turns to get that breakfast out. I’ll go start the spare boiler.');
    await d.say(VERA, 'Two blue records got in with the coal. Finish the round beside one and you’ll catch it as it goes by. No need to put your weapon down.');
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
    await d.say(null, 'A whole shift pours back into the workers at once. One man puts down his shovel and runs for a bus that left in February.');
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
  await d.say(VERA, 'You can take the whole breakfast. Wait. There’s a bit stuck to the inside. Here you go.');
  await d.say(null, 'She taps a crumb into your hand. You remember how it feels to be carried up a flight of stairs pretending to be asleep.');
  w.did(w.has('orange-forgot') ? 'You paid for Ada’s breakfast with your first morning in Washington.' : 'You brought the sound of a kitchen back from Furnace No. 3.');
};
