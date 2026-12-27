import { namesOf, type Mate } from './companions';
import { recipeFor } from './recipes';
import type { Tale, World } from './world';

/** They had the same problem while the party was away. How they solved it is theirs. */
function sketch(one: Mate, two: Mate, first: string, second: string) {
  return { pair: [one, two] as const, lines: [first, second] as const, signature: `house-${one}-${two}` };
}

export type House = ReturnType<typeof sketch>;

const houses = [
  sketch('maren', 'brannoch',
    'I said we ought to have a place to fall back to. He put a chimney on it.',
    'She drew the smoke. Very particular about which way the wind was blowing.'),
  sketch('grukka', 'maren',
    'She followed my tracks all the way back to camp. Show her, Captain. Which ones were mine?',
    'The ones going backwards. She wanted to see if I was keeping up.'),
  sketch('pip', 'maren',
    'Go on. Tell them what you shouted when you saw me.',
    'I said, “There’s my boy.” I was a little out of breath.'),
  sketch('fizzwick', 'maren',
    'She sang so I could find my way back. You’ll never guess what she sang.',
    'Neither did you. I was on the fourth verse when you asked me to start.'),
  sketch('maren', 'ilyrene',
    'She worked out exactly how far we could get from each other and still hear a shout.',
    'In theory. She kept coming back before I’d finished counting.'),
  sketch('brannoch', 'grukka',
    'I should like it entered in the record that I found my way back without help.',
    'Entered. Take your foot off the end of my rope.'),
  sketch('brannoch', 'pip',
    'I heard that whistle and I came running. Thought he had his foot in a trap.',
    'I did, the first time. The second time I just wanted you to come running.'),
  sketch('fizzwick', 'brannoch',
    'We set out at noon to find a better place to live. We’ve inspected every tree from here to here.',
    'This one’s got a good neighbour.'),
  sketch('ilyrene', 'brannoch',
    'There are six possible ways back to the same fire. I tried every one of them.',
    'Six times I got up to put the kettle on. I’m leaving it on now.'),
  sketch('grukka', 'pip',
    'I told him to stay where he was if he got lost. He sat down in the middle of a stream.',
    'Your exact words were “Don’t move an inch.” I took my boots off. I thought you’d be proud.'),
  sketch('grukka', 'fizzwick',
    'I can tell his voice from an echo now.',
    'She shouts “That was lovely.” I say thank you. The echo just agrees with her.'),
  sketch('ilyrene', 'grukka',
    'I had a very good map. Then the trees moved.',
    'It’s still a good map. We’re using it to catch them at it.'),
  sketch('pip', 'fizzwick',
    'I used to know which alley he was in by the sound of people shutting their windows.',
    'And every time I looked down there was Pip. Sitting on the kerb, with his lunch.'),
  sketch('pip', 'ilyrene',
    'She made me empty my pockets. All the way back through the trees. A button every ten steps.',
    'I’ve been back for every one. You counted them twice. You can stop looking at my cuffs.'),
  sketch('fizzwick', 'ilyrene',
    'I wrote us a walking song. If you get to the end and you can’t see the house, you turn round.',
    'It took some persuasion to get him to put an end on it.'),
];

export function houseArtists(w: World) {
  const cooks = recipeFor(w.tale)?.cooks;
  const waiting = houses.filter(h => h.pair.every(m => w.bond(m).standing === 'camp' && !w.fedUp(m)));
  return waiting.find(({ pair }) => !pair.every(m => cooks?.includes(m)) && !pair.every(m => w.wearsKnot(m))) ?? waiting[0];
}

export const houseDrawing = (tale: Tale) => houses.find(h => tale.flags.includes(h.signature));

export function chalkNote(tale: Tale) {
  const art = houseDrawing(tale);
  if (!art) return;
  const names = namesOf(art.pair);
  if (tale.flags.includes('house-light')) return { icon: 'chalk', name: 'A light in the window', text: `${names} drew a house at the Siding. You left a light on for them.` };
  const used = tale.flags.includes('house-open');
  const over = tale.flags.includes('street-peace') || tale.flags.includes('street-blood') || tale.slain.includes('vane');
  const path = used ? 'A child drew the path back. The two towns followed it together.'
    : over ? 'The path stops at the edge of the board.' : 'Find the girl with the rake on M Street. She can draw the other end of the path.';
  return { icon: 'chalk', name: 'Blue chalk', text: `${names} drew a house at the Siding. ${path}` };
}
