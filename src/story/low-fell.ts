import type { Cast } from '../rules/monster';
import { footprint } from '../rules/grid';
import type { Chapter, Director, MillBank, Speaker } from './director';
import { trainCrew } from './driving';
import { SELA } from './finale';
import { here } from './number-six';
import { TRAVELLER, as, chorus, only } from './people';
import { millChest } from './relief-fund';
import { FOURTH_ACT, GIRL } from './school';
import type { World } from './world';

export const MILLER: Required<Speaker> = {
  name: 'Pella Hurn', look: { ...TRAVELLER, cloth: '#557658', accent: '#e6c18c', hair: '#793e2c', features: ['kettle-apron', 'braids'] },
};
export const HOME_SELA = { ...SELA, look: { ...SELA.look, features: ['satchel' as const] } };
export const selaHome = (w: World) => w.tale.ending === 'dean' || w.tale.ending === 'nonstop' || w.tale.letter?.id === 'dean';
const chest = { x: 11, y: 12 };

function bank(w: World) {
  return [here(MILLER, 'pella', 8, 5, 7, 6), here(GIRL, 'driver', 7, 7, 7, 6),
    ...(selaHome(w) ? [here(HOME_SELA, 'sela', 8, 7, 7, 6)] : [])];
}

const atMill = (person: Required<Speaker>, bank: MillBank['bank']) => ({ ...person, acting: { bank } });

async function arrival(d: Director, w: World) {
  const yard = { x: 11.5, y: 3.4 };
  await d.look(yard, 1.24, { acting: { arriving: trainCrew(w, true).slice(0, 2), pears: w.has('thirty-pears') } });
  await d.say(null, 'Low Fell. A few roofs above the water. The school train comes to rest on a shelf of rock where the platform was.');
  await d.look(yard, 1.24, { acting: { bank: 'water' } });
  await d.say(null, 'The mill wheel turns slowly the wrong way. A woman with a dry coat over her head is knee-deep in the yard.');
  await d.look({ x: 7, y: 6.5 }, 0.89);
  await d.say(atMill(MILLER, 'towels'), 'How many can you take? I’ve got forty-six up the hill. Forty-seven if the baby’s born before we leave.');
  await d.say(atMill(GIRL, 'towels'), 'We’ll take all of you. I can warm a seat for the mother. Do you need towels?');
  await d.say(atMill(MILLER, 'gate'), 'I’ve got towels. Can you get that gate up? The river’s running back into the houses. We can’t get her down the hill.');
  if (selaHome(w)) {
    await d.say(atMill(HOME_SELA, 'sela'), w.tale.ending === 'dean' ? 'You! From the night train. I’d know you anywhere. How’s the professor getting on with the vowels?'
      : w.tale.letter?.id === 'dean' ? 'I’m Sela. Did anybody ever find my walking guide? It’s green. The corners are a bit soft.'
      : 'I’m Sela. You brought us all home. I should have invited you for tea while we still had a kitchen.');
    await d.say(atMill(MILLER, 'niece'), 'That’s my niece. She came back from school with a book for a pillow and half a dozen people who didn’t know where to go.');
    await d.say(atMill(HOME_SELA, 'sela'), 'I know a way over the hill. I’ll start them down when I see the wheel turn the right way.');
    w.flag('sela-home');
  } else {
    await d.say(atMill(MILLER, 'pella'), 'Pella Hurn. It’s my mill. I came down to meet my niece off the train. Have you seen her? Dark hair. Satchel she won’t let anybody carry.');
    await d.look({ x: 7, y: 6.5 }, 0.89, { acting: 'sela-stitches' });
    await d.say(null, 'She turns the collar out. SELA, in tiny green stitches. The coat is dry on the inside.');
    if (w.tale.ending === 'dark') await d.say(atMill(MILLER, 'pella'), 'If you find her train, tell her I’ve put a candle in the mill window. She’ll know which way to walk.');
    else await d.say(atMill(MILLER, 'pella'), 'She knows the way home. We’ll have to leave word where home’s gone.');
    w.flag('selas-coat');
  }
  await d.say(atMill(MILLER, 'pella'), 'Mind the hearth crabs. They come down for the chimney pots. That big one’s walked off with the roof of my washhouse.');
  await d.say(atMill(GIRL, 'towels'), 'There’s something in the chimney. I saw it move.');
  w.flag('mill-bank');
}

async function open(d: Director, w: World) {
  await d.look({ x: 11.4, y: 12.3 }, 0.62);
  await d.lid(chest, true);
  const item = w.openChest(millChest(w));
  w.earn(9);
  w.flag('mill-chest');
  await d.look({ x: 11.4, y: 12.3 }, 0.62, { acting: 'mill-silk' });
  await d.say(null, 'The lid lifts with a sigh. Inside, a strip of oiled silk. A childish hand has written FOR THE PEOPLE WHO COME WHEN THE RIVER GETS IN.');
  await d.say(null, item ? `Nine silver and ${item.name}. ${item.text}` : 'Nine silver in a little purse shaped like a fish.');
  if (w.has('sela-home')) await d.say(atMill(HOME_SELA, 'bus'), 'I put that in there when I was six. I thought you might have had to take the bus.');
}

async function watch(d: Director, w: World) {
  for (;;) {
    await d.look({ x: 11, y: 7 }, 1.38);
    const id = await d.roam([
      { id: 'mill-box', label: 'Open mill chest', at: chest, done: w.has('mill-chest') },
      { id: 'pots', label: 'Broken chimney pots', at: { x: 4, y: 3 }, done: w.has('crab-young') },
      { id: 'wheel', label: 'Check the wheel', at: { x: 12, y: 3 }, height: 5.2, done: w.has('mill-wheel') },
      { id: 'gate', label: 'Reach the floodgate', at: { x: 10, y: 6 }, purpose: 'lead' },
    ]);
    if (id === 'mill-box') await open(d, w);
    else if (id === 'pots') {
      await d.look({ x: 4, y: 3.5 }, 0.63, { acting: { millYard: 'pot' } });
      await d.say(null, 'A tick like knitting needles. A chimney pot takes a short, brisk walk between two barrels. Eight tiny legs underneath.');
      await d.say(atMill(MILLER, 'pella'), 'Young ones. They’ve been trying to get back to their mother all morning.');
      if (w.along('grukka')) await d.say({ ...as('grukka'), acting: { millYard: 'gap' } }, 'Leave a gap. Let her see them coming. A mother won’t know you’re helping till you take your hands away.');
      w.flag('crab-young');
    } else if (id === 'wheel') {
      await d.look({ x: 12.5, y: 3.25 }, 0.74, { acting: { millYard: 'hook' } });
      await d.say(null, 'Every time a paddle comes up, its pin slips half an inch past an empty hook on the gate.');
      await d.say(atMill(MILLER, 'gate'), 'My father could catch a pin with a loop of rope. One turn of the wheel and up came the gate. Then the river took the rope.');
      w.flag('mill-wheel');
    } else break;
  }
}

async function openGate(d: Director, w: World) {
  const crabs: Cast[] = [
    { id: 'hearth-crab', name: 'The Washhouse', hpByParty: [27, 37, 46, 54], at: { x: 13, y: 5 } },
    { id: 'hearth-crab', hpByParty: [20, 20, 32, 32], at: { x: 15, y: 8 } },
    { id: 'giant-rat', at: { x: 16, y: 6 } },
    { id: 'giant-rat', at: { x: 14, y: 9 } },
  ];
  await d.meet(crabs);
  await d.look({ x: 13.4, y: 6.1 }, 1.05, { acting: { millYard: 'mother' } });
  await d.say(null, 'A roof walks sideways out of the water. Two black eyes rise on stalks. The chimney starts to tick.');
  await d.say({ ...MILLER, acting: { millYard: 'winch' } }, 'Blue ironwork there, by my feet. Plant your boots on it and turn the winch. Two good pulls. Mind those claws.');
  const plan = await d.choose(null, 'The mill gate is holding the river in the village.', [
    ...only(w.has('crab-young'), { id: 'nest', text: 'Make a path for the little ones. Let them go to her.', why: 'Move the family away from the winch' }),
    ...only(w.has('kavi-rope') && w.has('mill-wheel'), { id: 'sling', text: 'Tie Kavi’s rope between the hook and a paddle.', why: 'Let the wheel lift the gate' }),
    { id: 'decoy', text: 'Mimic the ticking. Lead her away.', check: { skill: 'nature', dc: 24 }, why: 'On a miss, hold the winch' },
    { id: 'winch', text: 'Take the winch.', why: 'Fight · Hold a blue square at two round ends or defeat every foe' },
  ]);
  if (plan.id === 'winch' || plan.passed === false) {
    if (plan.passed === false) await d.say(null, 'The ticking stops. All the little black eyes turn your way.');
    await d.say(atMill(GIRL, 'towels'), 'You can take turns on the winch. I’ll keep the road clear.');
    const report = await d.fight(crabs, { kind: 'winch', sites: footprint({ x: 10, y: 6 }, 2) });
    w.afterFight(report);
    if (report.defeated === 0) w.flag('clean-winch');
    w.flag('took-winch');
    await d.crowd(bank(w));
  } else {
    if (plan.id === 'nest') {
      await d.look({ x: 13, y: 6 }, 0.86, { acting: { millYard: 'nest' } });
      await d.say(null, 'One after another the little chimneys cross the yard. The last is a thimble. You wait for it to climb aboard.');
      w.flag('thimble');
      w.judged({ grukka: 1 });
    } else if (plan.id === 'sling') {
      await d.look({ x: 12.5, y: 3.25 }, 0.74, { acting: { millYard: 'rope' } });
      await d.say(null, 'Two turns around the hook. The wheel takes up the slack. You get your hands out just in time.');
      w.flag('rope-used');
    } else await d.say(null, 'You click your tongue until it aches. The big crab follows you sideways down the bank. Pella runs for the winch.');
    await d.meet([]);
    w.flag('crabs-spared');
  }
  await d.look({ x: 10, y: 3.5 }, 0.96, { acting: { millYard: 'wash' } });
  await d.showObject('mill-open', true);
  w.flag('mill-open');
  await d.say(null, 'The gate rattles up. A young birch comes through sideways, leaves and all. The wheel shudders, then spins the right way.');
  await d.say(atMill(MILLER, 'pella'), 'There’s the road. Get up to the houses while the water’s falling.');
  await chorus(d, w, {
    brannoch: 'Someone’s waving a pillowcase. Where’s the woman who needs the towels?',
    pip: 'I can see something sticking out of the roof. The top of a station clock.',
    grukka: w.has('thimble') ? 'There goes the thimble. Riding on the chimney like a king.' : 'Follow the fence. That mud’ll take your boots.',
  }, 1);
  w.did('You opened the mill gate at Low Fell. Forty-six people are still up the hill.');
}

export const LOW_FELL: Chapter = {
  id: 'low-fell', title: 'The Roof of the Washhouse', place: FOURTH_ACT,
  lead: w => w.has('mill-open') ? 'Go up the hill to the village.' : w.has('mill-bank') ? 'Raise the floodgate. Check the pots or the wheel for a way past the crabs.' : 'Find out who needs help at Low Fell.',
  async play(d, w) {
    await d.scene('lowfell', 'dusk');
    await d.crowd(bank(w));
    await arrival(d, w);
    await watch(d, w);
    await openGate(d, w);
    if (!w.has('mill-chest')) {
      const leave = await d.roam([
        { id: 'mill-box', at: chest, label: 'Open mill chest' },
        { id: 'uphill', at: { x: 18, y: 5 }, label: 'Climb to the village', purpose: 'exit' },
      ]);
      if (leave === 'mill-box') await open(d, w);
    }
  },
};
