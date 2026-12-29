import type { Director, Speaker } from './director';
import { lostMorning } from './mornings';
import { FIRE } from './supper';
import type { Tale, World } from './world';

const drawings = [
  {
    id: 'draw-hound', mark: 'hound', name: 'a dog with three tails',
    start: 'Draw a dog. Leave off the tail.',
    finish: 'Em puts on three tails. One is wagging so hard it’s a blur.',
    reason: 'What if he’s glad to see three people at once?',
  },
  {
    id: 'draw-engine', mark: 'engine', name: 'a train in boots',
    start: 'Draw an engine. Leave off the wheels.',
    finish: 'Em gives the engine a pair of big lace-up boots.',
    reason: 'There. When the track runs out it can walk the rest of the way.',
  },
  {
    id: 'draw-moon', mark: 'moon', name: 'a ladder to the moon',
    start: 'Draw a roof. Leave a little moon above it.',
    finish: 'Em puts a ladder against the moon. The bottom rung sits on the chimney pot.',
    reason: 'You first. I’ll hold it steady.',
  },
] as const;

export type WindowSign = typeof drawings[number]['mark'];
export const windowSign = (t: Tale) => drawings.find(d => t.flags.includes(d.id));

export async function ourSign(d: Director, w: World, em: Speaker) {
  await d.say(em, w.has('say-truth') ? 'When you said you didn’t think of me at all, I nearly put the phone down. Then I thought, what did I ever know about you? Mostly how you did your hair.'
    : w.has('say-gate') ? 'You came looking for me at the gate. I was waving both arms. I could see you waving too. That’s the trouble with glass.'
    : w.has('say-sorry') ? 'You said you were sorry you never listened. There was a whole week I spent telling you to get that tooth seen to.'
    : 'I tried waving at you once in a shop window. You waved too. I still don’t know which of us started it.');
  if (w.has('lost-wood')) {
    await d.say(em, 'That old yellow dog. I missed the end of the story. Did you get to keep him?');
    await d.say(null, 'You tell Em how the dog waited until somebody came to the door. Then he went all the way back into the wood for your hat.');
  } else if (w.has('lost-train')) {
    await d.say(em, 'When we were both talking, I heard you say eight forty-seven. And something about your boots on the stairs. Could you hear mine?');
    await d.say(null, 'There was a little scrape after every step. You always thought it was a loose buckle.');
  } else if (w.has('lost-town')) {
    if (lostMorning(w.tale)) {
      await d.say(em, 'That morning you sold. I kept trying to see it from my side. There’s a hole there too. Shall we make one up?');
      await d.say(null, 'Between you, you invent a morning when the whole city slept in. You went up and down the streets feeding the parking meters.');
    } else {
      await d.say(em, 'I missed the end of your story about the city. Were you looking up at the roofs?');
      await d.say(null, 'You remember a man on a scaffold, eating a pear. From the street it looked as though he was sitting on the moon.');
    }
  }
  await d.say(em, 'Next time you see me in a window, how will you know it’s me? Here. Start a picture. I’ll finish it.');
  const choice = await d.choose(null, 'Em breaks a stick of charcoal in two and gives you half.', drawings.map(x => ({ id: x.id, text: x.start })));
  const picture = drawings.find(x => x.id === choice.id)!;
  w.flag(picture.id);
  await d.look(FIRE, 0.72, { acting: { windowSign: picture.mark, complete: false } });
  await d.say(null, 'You lift your hand. Em’s hand keeps moving.');
  await d.look(FIRE, 0.72, { acting: { windowSign: picture.mark, complete: true } });
  await d.say(null, picture.finish);
  await d.say(em, picture.reason);
  w.did('You and Em drew ' + picture.name + ' together. Now you’ll know each other in the glass.');
}
