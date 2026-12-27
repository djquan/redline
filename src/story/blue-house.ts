import { namesOf, type Mate } from './companions';
import { recipeFor } from './recipes';
import type { Tale, World } from './world';

interface Address { name: string; line: string }

/** They had the same problem while the party was away. How they solved it is theirs. */
function sketch(one: Mate, two: Mate, first: string, second: string, left: Address, right: Address) {
  return { pair: [one, two] as const, lines: [first, second] as const, addresses: [left, right] as const, signature: `house-${one}-${two}` };
}

export type House = ReturnType<typeof sketch>;

const houses = [
  sketch('maren', 'brannoch',
    'I said we ought to have a place to fall back to. He put a chimney on it.',
    'She drew the smoke. Very particular about which way the wind was blowing.',
    { name: 'West Chimney', line: 'West Chimney. See which way I drew the smoke? That’s west.' },
    { name: 'Fair Wind', line: 'Fair Wind. You’ve walked into the teeth of it long enough, Captain. Time you had it at your back.' }),
  sketch('grukka', 'maren',
    'She followed my tracks all the way back to camp. Show her, Captain. Which ones were mine?',
    'The ones going backwards. She wanted to see if I was keeping up.',
    { name: 'Backtrack', line: 'Backtrack. I got two miles out of a captain before she noticed I’d turned round.' },
    { name: 'Fox Lane', line: 'Fox Lane. I knew which prints were yours, Grukka. I was waiting to see what you’d do when you got to the foxhole.' }),
  sketch('pip', 'maren',
    'Go on. Tell them what you shouted when you saw me.',
    'I said, “There’s my boy.” I was a little out of breath.',
    { name: 'My Boy’s Place', line: 'My Boy’s Place. I’m prepared to go to some expense for a sign that says that.' },
    { name: 'Holt House', line: 'What about Holt House? If you want the name, Pip, you’re welcome to it.' }),
  sketch('fizzwick', 'maren',
    'She sang so I could find my way back. You’ll never guess what she sang.',
    'Neither did you. I was on the fourth verse when you asked me to start.',
    { name: 'Verse Four', line: 'Verse Four. We can paint the words round the door so you don’t forget them.' },
    { name: 'Quiet Hours', line: 'Quiet Hours. If you write that song down where people can see it, I’ll deny everything.' }),
  sketch('maren', 'ilyrene',
    'She worked out exactly how far we could get from each other and still hear a shout.',
    'In theory. She kept coming back before I’d finished counting.',
    { name: 'Hailing Hill', line: 'Hailing Hill. If I shout from the top of it, you’ll hear me down in the town.' },
    { name: 'Within Earshot', line: 'Within Earshot. I was thinking of somewhere you could just speak.' }),
  sketch('brannoch', 'grukka',
    'I should like it entered in the record that I found my way back without help.',
    'Entered. Take your foot off the end of my rope.',
    { name: 'Ropewalk', line: 'Ropewalk. I’ve made a little rail along the steps with what was left of yours.' },
    { name: 'Loose Ends', line: 'Loose Ends. I’ll be wanting it back, by the way. I’ve tied myself to the other end.' }),
  sketch('brannoch', 'pip',
    'I heard that whistle and I came running. Thought he had his foot in a trap.',
    'I did, the first time. The second time I just wanted you to come running.',
    { name: 'One Whistle', line: 'One Whistle. That’s all it takes to get me here. Even if you’re just putting the tea on.' },
    { name: 'Two Whistles', line: 'Two Whistles. I’ve been teaching him the second one. What if he wants me?' }),
  sketch('fizzwick', 'brannoch',
    'We set out at noon to find a better place to live. We’ve inspected every tree from here to here.',
    'This one’s got a good neighbour.',
    { name: 'Good Neighbours', line: 'Good Neighbours. I’m having my piano delivered on Monday.' },
    { name: 'Next Door', line: 'Next Door. That’s where you’ll be playing it. I’ve put a little room on.' }),
  sketch('ilyrene', 'brannoch',
    'There are six possible ways back to the same fire. I tried every one of them.',
    'Six times I got up to put the kettle on. I’m leaving it on now.',
    { name: 'Six Ways', line: 'Six Ways. I’ve checked the distances. Your front door’s the same walk by any of them.' },
    { name: 'Kettle End', line: 'Kettle End. Whichever road you take, Ilyrene, I can see you coming from the stove.' }),
  sketch('grukka', 'pip',
    'I told him to stay where he was if he got lost. He sat down in the middle of a stream.',
    'Your exact words were “Don’t move an inch.” I took my boots off. I thought you’d be proud.',
    { name: 'Streamside', line: 'Streamside. Good fishing. Caught a pickpocket down there once.' },
    { name: 'Dry Socks', line: 'Dry Socks. I know a very grateful pickpocket who’d like to buy you a pair.' }),
  sketch('grukka', 'fizzwick',
    'I can tell his voice from an echo now.',
    'She shouts “That was lovely.” I say thank you. The echo just agrees with her.',
    { name: 'Echo Hill', line: 'Echo Hill. I told that hill it was lovely and it said so were my eyes.' },
    { name: 'Lovely Hill', line: 'Lovely Hill. Excellent taste. I’m going to have to find somewhere else to practise.' }),
  sketch('ilyrene', 'grukka',
    'I had a very good map. Then the trees moved.',
    'It’s still a good map. We’re using it to catch them at it.',
    { name: 'Moving Wood', line: 'Moving Wood. Put this address on the map in pencil, please.' },
    { name: 'Stay', line: 'Stay. I’d like to see a tree disobey a direct order in writing.' }),
  sketch('pip', 'fizzwick',
    'I used to know which alley he was in by the sound of people shutting their windows.',
    'And every time I looked down there was Pip. Sitting on the kerb, with his lunch.',
    { name: 'Lunch Hour', line: 'Lunch Hour. I’ve still got that tune in my head. You used to play it while I ate my sandwich.' },
    { name: 'Open Shutters', line: 'Open Shutters. You were my whole audience, Pip. I used to play it twice if you’d brought an apple.' }),
  sketch('pip', 'ilyrene',
    'She made me empty my pockets. All the way back through the trees. A button every ten steps.',
    'I’ve been back for every one. You counted them twice. You can stop looking at my cuffs.',
    { name: 'Button Row', line: 'Button Row. She’s still got one of mine. I can see the bulge in her cuff.' },
    { name: 'Ten Steps', line: 'Ten Steps. That’s how far apart the buttons were. I thought I might sew this one on your coat, if you’ll hold still.' }),
  sketch('fizzwick', 'ilyrene',
    'I wrote us a walking song. If you get to the end and you can’t see the house, you turn round.',
    'It took some persuasion to get him to put an end on it.',
    { name: 'Last Verse', line: 'Last Verse. That’s where you turn round and come home. She made me put that bit in.' },
    { name: 'Once More', line: 'Once More. I’ve reconsidered the ending. I’d rather walk a little further with you.' }),
];

export function houseArtists(w: World) {
  const cooks = recipeFor(w.tale)?.cooks;
  const waiting = houses.filter(h => h.pair.every(m => w.bond(m).standing === 'camp' && !w.fedUp(m)));
  return waiting.find(({ pair }) => !pair.every(m => cooks?.includes(m)) && !pair.every(m => w.wearsKnot(m))) ?? waiting[0];
}

export const houseDrawing = (tale: Tale) => houses.find(h => tale.flags.includes(h.signature));

export function houseAddress(tale: Tale) {
  const art = houseDrawing(tale);
  if (!art || !tale.flags.includes('house-light')) return;
  if (tale.flags.includes('house-left')) return art.addresses[0].name;
  if (tale.flags.includes('house-right')) return art.addresses[1].name;
}

export type BedStory = 'bed-wolf' | 'bed-trees';
export function bedStory(tale: Tale): BedStory | undefined {
  if (!tale.flags.includes('house-open')) return;
  if (tale.flags.includes('bed-wolf')) return 'bed-wolf';
  if (tale.flags.includes('bed-trees')) return 'bed-trees';
}

export function chalkNote(tale: Tale) {
  const art = houseDrawing(tale);
  if (!art) return;
  const names = namesOf(art.pair);
  const address = houseAddress(tale);
  if (address) return { icon: 'chalk', name: address, text: `For ${names}, ${address}, the Siding. Look for the light. Post goes under the blue door.` };
  if (tale.flags.includes('house-light')) return { icon: 'chalk', name: 'A light in the window', text: `${names} drew a house at the Siding. You left a light on for them.` };
  const used = tale.flags.includes('house-open');
  const over = tale.flags.includes('street-peace') || tale.flags.includes('street-blood') || tale.slain.includes('vane');
  const story = bedStory(tale);
  const path = story === 'bed-wolf' ? 'On the back of the slate, a wolf at Forest Glen. A very small howl in blue chalk.'
    : story === 'bed-trees' ? 'On the back of the slate, the little oak at Shady Grove. A girl with a rake is helping it aboard.'
    : used ? 'A child drew the path back. The two towns followed it together.'
    : tale.flags.includes('chalk-spent') ? 'The last bit of chalk ran out on your wrist.'
    : over ? 'The path stops at the edge of the board.' : 'Find the girl with the rake on M Street. She can draw the other end of the path.';
  return { icon: 'chalk', name: 'Blue chalk', text: `${names} drew a house at the Siding. ${path}` };
}
