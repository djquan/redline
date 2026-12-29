import { firstName, type Mate } from './companions';
import type { Director } from './director';
import { here } from './number-six';
import { as } from './people';
import type { World } from './world';

interface Answer { id: string; text: string; after: string }
interface Appointment {
  at: [number, number];
  ask: string;
  ways: [Answer, Answer];
}

const hours: Record<Mate, Appointment> = {
  maren: {
    at: [3, 4],
    ask: 'Heartsease. See the shape of the patch? That’s where I stood. I used to wish somebody would bring me flowers.',
    ways: [
      { id: 'press', text: 'Pick one for her book.',
        after: 'Maren opens her book of regulations to the very last blank page. “I’ve been saving that for what to do when the watch is over.”' },
      { id: 'sow', text: 'Sow a second pair of footprints.',
        after: 'Maren holds out the hem of her shirt full of seed. You start beside her left boot. Next year there’ll be two pairs of feet by the wall.' },
    ],
  },
  brannoch: {
    at: [9, 5],
    ask: 'I’ve just realised what’s odd about this. I can see the colour of your eyes. Most of the time I’m looking down into a pot.',
    ways: [
      { id: 'cold', text: 'Let the tea go cold.',
        after: 'You watch a tea leaf sink. Brannoch tells you about the first time he saw you. He gets the colour right.' },
      { id: 'refill', text: '“How do you take yours?”',
        after: '“Milk. Two sugars.” You’re halfway through pouring his second cup when he adds, very quietly, “Nobody ever asks.”' },
    ],
  },
  grukka: {
    at: [6, 11],
    ask: 'Three little noses in the reeds. Mum’s teaching them to swim. Are you going to sneeze?',
    ways: [
      { id: 'count', text: 'Hold your nose. Point to the other bank.',
        after: 'Four. No, five. Grukka puts a hand over your mouth. It takes you both a long time to stop shaking.' },
      { id: 'sneeze', text: 'Bury your face in her shoulder.',
        after: 'You make a noise like distant thunder. Five little heads pop up. Grukka whispers, “I suppose they’ve come to see us.”' },
    ],
  },
  pip: {
    at: [13, 9],
    ask: 'One clockwork train, secondhand, paid in full. See? He’s signed it. I thought you might like one that only goes when you tell it to.',
    ways: [
      { id: 'keep', text: 'Ask for the receipt as well.',
        after: 'Under “paid in full” there’s a column of tiny sums. Pip’s been putting by a penny a week. The paper’s soft along the folds.' },
      { id: 'wind', text: 'Give the key a turn.',
        after: 'It travels three inches and stops. “End of the line,” says Pip. He walks two fingers across the gap and climbs into your palm.' },
    ],
  },
  fizzwick: {
    at: [12, 6],
    ask: 'There. Comfortable? When you’re ready for the second bar, give me a nudge.',
    ways: [
      { id: 'rest', text: 'Stay in the first bar for the whole hour.',
        after: 'When you lift your head from his shoulder there’s a little burst of applause. Fizzwick’s taught the lute a new trick.' },
      { id: 'play', text: 'Nudge him twice.',
        after: 'He nudges you back, very precisely, in time. By the third verse you’re playing a duet for elbow and knee.' },
    ],
  },
  ilyrene: {
    at: [16, 5],
    ask: 'I expect we’ll have rain by six. Oh, for goodness’ sake. May I kiss you?',
    ways: [
      { id: 'kiss', text: '“Yes.”',
        after: 'The first drop of rain lands on the tip of your nose. You ask for a second kiss. “Of course. We have till six.”' },
      { id: 'weather', text: '“I’d like to watch the rain with you.”',
        after: 'She makes a little cloud above your heads. You lie back beside her. For an hour you watch the rain falling up.' },
    ],
  },
};

export async function anHour(d: Director, w: World) {
  const mate = w.sweetheart;
  if (!mate || !w.has('early-' + mate)) return;
  const { at: [x, y], ask, ways } = hours[mate];
  const friend = as(mate);
  await d.scene('siding', 'night', 'none');
  await d.crowd([
    here(friend, 'early', x, y, x - 1, y + 1),
    here({ name: w.you.name, look: w.you.look }, 'you', x - 1, y + 1, x, y),
  ]);
  const centre = { x: x - 0.5, y: y + 0.5 };
  const acting = { appointment: mate };
  await d.look(centre, 0.58, { acting: { ...acting, greeting: w.tale.ending === 'forward' ? 'sign' : 'hand' } });
  const when = w.has('send-sign') ? 'A year later, on Em’s birthday, ' : 'At the edge of the light, ';
  const greeting = w.tale.ending === 'forward' ? 'holds up a sign. HELP WANTED. Just below it, in smaller letters, JUST YOU.'
    : 'reaches through the window and takes your hand.';
  await d.say(null, when + firstName(mate) + ' ' + greeting + ' You have an hour in the glass. Outside, the second hand hardly moves.');
  const chosen = await d.choose({ ...friend, acting }, ask, ways.map(({ id, text }) => ({ id: 'hour-' + id, text })));
  const answer = ways.find(a => 'hour-' + a.id === chosen.id)!;
  w.flag(chosen.id);
  w.did('You met ' + firstName(mate) + ' an hour early. ' + answer.after);
  await d.look(centre, 0.58, { acting: { ...acting, answer: answer.id } });
  await d.say(null, answer.after);
}
