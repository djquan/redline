import { FURROW as row } from '../world/camp';
import type { Pt } from '../rules/grid';
import type { Director, Speaker } from './director';
import { as, TRAVELLER } from './people';
import type { Tale, World } from './world';

const focus = { x: row.x + 0.5, y: row.y + 0.5 };
export const packet = {
  id: 'barley', label: 'Paper bag', model: 'barley-bag', at: row, height: 1.65,
  footprint: [row], gatherAt: [{ x: 10, y: 12 }],
};

export function barleyWaiting(tale: Tale) {
  return tale.letter?.id === 'terminus' && !tale.ending && tale.level < 4
    && (tale.flags.includes('radio-line') || tale.flags.includes('radio-air'))
    && !tale.flags.includes('sow-siding') && !tale.flags.includes('sow-train');
}

export async function harvest(d: Director, w: World, seat: Pt) {
  const here = w.ours('fizzwick');
  const singer = as('fizzwick');
  await d.look(focus, 0.44);
  await d.say(null, 'A paper lunch bag, folded over twice. Something small and hard rolls into the crease.');
  await d.showObject('barley-bag', false);
  await d.look(focus, 0.44, { acting: { barley: 'bag' } });
  await d.say({ name: 'An · on the bag' }, 'Payment in full for one box of gloves. Would you tell the little man who got me off the train I’m doing fine? Tell him the chair goes back.');
  await d.look(focus, 0.63);
  if (here) {
    await d.walk('fizzwick', [{ x: 12, y: 11 }]);
    await d.say(singer, 'I got her off the train? Was it the tune?', 'No. Don’t tell me. If you tell me I’m going to get it right, I’ll start showing off.');
    if (!w.has('song') && !w.full) {
      await d.say(singer, 'I’ve got the rest of those two notes. They’re for when the train gets where it’s going. Take me with you and I’ll play them when you say.');
      w.flag('song');
    }
    w.regard('fizzwick', 1);
  } else if (w.dead('fizzwick')) await d.say(null, 'You say it out loud for Fizzwick. It’s the sort of detail he’d have liked.');
  else await d.say(null, 'You fold the message along the crease. You’ll give it to Fizzwick if you see him.');
  const c = await d.choose(here ? singer : null, here ? 'Barley! Where shall we plant it?' : 'There’s seed barley in the bag. Enough for a little field.', [
    { id: 'sow-siding', text: '“Here. People come in hungry.”' },
    { id: 'sow-train', text: '“Let the passengers plant it.”' },
  ]);
  w.flag(c.id);
  if (c.id === 'sow-siding') {
    await d.look(focus, 0.46);
    await d.showObject('barley-field', true);
    await d.say(null, 'You scratch a furrow with the edge of your ticket. A shoot parts the tiles. By the time you reach the yellow line, the grain is bending in the wind.');
    if (here) await d.say(singer, 'Listen. I thought that was the sea.');
    w.did('You planted An’s barley for the next party to reach the Siding.');
  } else {
    await d.look(focus, 0.44, { acting: { barley: 'seed' } });
    await d.say(null, 'You fold the bag into a row of little envelopes. One pinch of barley in each. On every one you write the same address.');
    await d.look(focus, 0.63);
    if (here) await d.say(singer, 'To whoever gets off here. That’ll do it. Covers everybody.');
    w.did('You put An’s seed into envelopes for the passengers on the last train.');
  }
  if (here) await d.walk('fizzwick', [seat]);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

const AN: Required<Speaker> = {
  name: 'An', look: { ...TRAVELLER, body: 'Rogue', hair: '#302837', cloth: '#138579', accent: '#fff0b2', features: ['glow', 'glasses'] },
};
export const passenger = { ...AN, id: 'extra-an', at: { x: 10, y: 5 }, facing: { x: 8, y: 6 } };

export async function passItOn(d: Director, w: World) {
  if (!w.has('sow-train')) return;
  await d.look(passenger.at, 0.51);
  await d.say(null, 'The first woman you offer an envelope to is carrying a paper lunch bag. Two little grease spots, exactly where yours were.');
  await d.say({ ...AN, acting: 'an-lunch' }, 'Excuse me. That’s my lunch.');
  await d.look(passenger.at, 0.51, { acting: { barley: 'coffee' } });
  await d.say(null, 'She fits the corner of your envelope against the corner of her bag. The two halves of a coffee ring meet.');
  await d.look(passenger.at, 0.51);
  await d.say({ ...AN, acting: 'an-address' }, 'I’m An. I work in a dentist’s office. I was going to have my sandwich on the train and get off at the next stop.');
  if (w.along('fizzwick')) {
    await d.say({ ...as('fizzwick'), to: AN, acting: 'an-bard' }, 'Do you like barley?');
    await d.say({ ...AN, to: as('fizzwick'), acting: 'an-bard' }, 'I suppose I could learn.');
  }
  await d.say({ ...AN, acting: 'an-address' }, 'Pass those down here. There’s a man at the back who’s kept a geranium alive in a paper cup for sixty years.');
  w.flag('seed-delivered');
  w.did('An passed your envelopes down the car, all the way to the man with the geranium.');
}

export async function cropReport(d: Director, w: World) {
  const field = w.has('sow-siding');
  if (!field && !w.has('seed-delivered')) return;
  await d.look({ x: 7, y: 6 }, 0.6, { acting: { barley: field ? 'bread' : 'flower' } });
  await d.say(null, field
    ? 'A second parcel, still warm. The first harvest at the Siding made seven loaves. Six went to people waiting for a train. Hob cuts the seventh very thin so everybody gets some.'
    : 'In the fold, a pressing of a red geranium. Tied to the stem with dental floss, one perfect ear of barley.');
  await d.look({ x: 7, y: 6 }, 0.6);
}
