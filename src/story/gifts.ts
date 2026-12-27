import { BOONS } from '../rules/boons';
import { toCreature } from '../rules/character';
import { setOf } from '../rules/sets';
import { gear } from './pack';
import { buildOf, type Mate, type World } from './world';

/** A gift must never replace what the line gives back at dawn. */
export const KEEPSAKES: Record<Mate, string> = { maren: 'deadman', brannoch: 'vest', grukka: 'spark', pip: 'shoulder', fizzwick: 'token', ilyrene: 'transfer' };

export const SHELVES = [['token', 'boots', 'vest'], ['badge', 'spark', 'scratcher'], ['deadman', 'coat', 'whistle']] as const;
export type Present = typeof SHELVES[number][number];

/** Only permanent knowledge affects the stock. Moving shared gear while browsing is safe. */
export function stock(w: World, night: 0 | 1 | 2, friend?: Mate) {
  const build = friend ? buildOf(friend) : w.you, wearer = toCreature(w.grown(build));
  return SHELVES[night].filter(id => (!friend || KEEPSAKES[friend] !== id) && BOONS[id]!.fits(wearer) &&
    !w.tale.finds[build.id]?.includes(id) && !w.has('returned-' + id) && !w.tale.pack?.some(f => f.id === id));
}

export function keepsakeHint(w: World, id: string, friend?: Mate) {
  const set = setOf(id)!;
  const { worn, fixed, sets } = gear(w.tale, w.grown(friend ? buildOf(friend) : w.you));
  if (sets.includes(set)) return set.name + ' already active';
  const partner = [...worn, ...fixed].find(key => set.pieces.includes(key));
  return partner ? 'Completes ' + set.name + ' with ' + BOONS[partner]!.name + ' · ' + set.text : set.name;
}

export const UNWRAP: Record<Present, Partial<Record<Mate, string>>> = {
  token: {
    maren: 'When I was posted to the wall we used to toss for the dry end. Both sides were heads. I spent a winter standing in a puddle before I thought to look.',
    brannoch: 'Mind if I drill a hole in it? My father wore his on a string. You could hear him coming up the stairs.',
    grukka: 'Put it on my thumb. There. Pick a hand. No, you’re supposed to shut your eyes.',
    pip: 'A present? Hang on. I need to give you back the one I took out of your pocket.',
    ilyrene: 'If I write down the result of every toss, will you promise to stop me at a hundred? Fifty. Stop me at fifty.',
  },
  boots: {
    maren: 'I could get from one end of the watch to the other before the bell stopped ringing. Let me try. Start counting.',
    brannoch: 'Room for two pairs of socks. You have no idea what a luxury that is.',
    grukka: 'Soft soles. Good. Turn round. Tell me when you hear me leave.',
    pip: 'They’re my size. Nobody’s ever got me anything my size. I usually stuff the toes with somebody’s letters.',
    fizzwick: 'Listen to that heel. Two quick ones and a drag. Oh, I know what the middle eight wants now.',
    ilyrene: 'Lace them up to here and I can run in them. Yes, I’m aware I could shut the book. Hold this end.',
  },
  vest: {
    maren: 'I could see you in this from the far side of the field. Oh. You want to be able to see me.',
    grukka: 'Every deer for half a mile is going to know where I am. Good day to go fishing.',
    pip: 'You’ll always know where I am in this. That did occur to you, didn’t it?',
    fizzwick: 'You can see me with your eyes shut. I’ve been trying to do that for years.',
    ilyrene: 'Pockets on the inside, too. Give me back those three books.',
  },
  badge: {
    maren: 'See how they’ve filed down the point of the pin? Somebody carried a baby in this uniform.',
    brannoch: 'I used to make these. You hammer the name in from behind, backwards. Ruined a few good bits of brass learning my S.',
    grukka: 'Does this mean I can tell people to get their feet off the seats? I’ll need to practise the voice.',
    pip: 'You know how many doors you can open by looking cross and pointing at one of these? Let’s count.',
    fizzwick: 'Transit Authority. That’s five syllables and a tremendous responsibility.',
    ilyrene: 'Is there a little room somewhere with records in it? Will this get me in?',
  },
  spark: {
    maren: 'It bit me. No, leave it. I’m thinking about the next man who tries to take my sword away.',
    brannoch: 'Blue goes there. Red goes there. Stand back. I’ve said that in the wrong order.',
    pip: 'The lock on the front of that thing just clicked. Did you hear it? Give me another minute.',
    fizzwick: 'Put your finger here. Hear that? It’s exactly a B flat. Don’t lick it.',
    ilyrene: 'I can make the hair on my arm stand up from an inch away. Two inches. Hold my sleeve.',
  },
  scratcher: {
    maren: 'I’m saving the last square. Till I scratch it, I can afford a little house.',
    brannoch: 'Two cherries. My wife used to make a preserve so sour you’d feel it behind your ears. I’d give a great deal for a spoonful.',
    grukka: 'You do this with the edge of a coin? I thought that was what the little knife was for.',
    pip: 'You hold it to the fire and I’ll look through the back. We can put it down if we don’t like the answer.',
    fizzwick: 'If this comes up bells we’re all eating off plates tomorrow.',
    ilyrene: 'I know exactly what my chances are. Pass me a coin.',
  },
  deadman: {
    brannoch: 'It’s worn to the shape of a hand. A little smaller than mine. Here, feel where the thumb went.',
    grukka: 'Good grip. You can pull somebody your own weight up a bank with that.',
    pip: 'You let go and the whole thing stops? Why didn’t we give one to the horse?',
    fizzwick: 'You’ve given me a very good reason to keep my hand shut. Now find me something for my mouth.',
    ilyrene: 'So when the driver falls asleep the train stops itself. I want the same arrangement for a candle.',
  },
  coat: {
    maren: 'I’ve slept sitting up in a coat like this. You tuck the tails under your knees. Keeps the wind out.',
    brannoch: 'The lining’s come away a bit. I’ll sew it up before bed. Want anything mended while I’ve got the needle out?',
    grukka: 'There’s room for a rabbit in this pocket. I’m going to put a sandwich in it and see what happens.',
    pip: 'Sewn shut. Sewn shut. Ah. There’s the real pocket.',
    fizzwick: 'How does it look when I turn round quickly? No, wait. I’ll do it properly.',
    ilyrene: 'Somebody’s written directions in the collar. Left at the bakery. There must have been a bakery.',
  },
  whistle: {
    maren: 'One for halt, two for trouble, three for supper. I should have started with supper.',
    brannoch: 'I’ll wrap the pea in a bit of cloth till morning. Otherwise I know exactly who’ll be blowing it at three.',
    grukka: 'Two short ones if you need me. You’ll hear one back. That’s how you’ll know I’m coming.',
    pip: 'If I blow this behind somebody, which way do you think they’ll look first?',
    fizzwick: 'Give me a minute with it. I’ve nearly got a second note.',
    ilyrene: 'There’s a little ball in there. How did they get it through that hole?',
  },
};

/** What each companion picks up once they've decided to stay. */
const FOUND: Record<Mate, string> = {
  maren: 'Maren tries the grip of the Dead Man’s Handle. “Room for two hands,” she says, moving hers over.',
  brannoch: 'Brannoch pulls a yellow Safety Vest over his mail. “There. She’ll see me in a crowd.”',
  grukka: 'Grukka follows a blue spark across the sleepers. She comes back with a coil of Live Wire purring in her hand.',
  pip: 'Pip finds a book called Sharp Elbows, a guide to getting through crowds. He’s drawn in half the shortcuts by breakfast.',
  fizzwick: 'Fizzwick catches a Lucky Token on the first bounce. Both sides have his good profile.',
  ilyrene: 'Ilyrene holds a Transfer Slip up to the light. “Oh,” she says. “You can change your mind.”',
};

/** The first thing they do with a new keepsake can depend on what you put in their hands. */
export function morningFind(w: World, friend: Mate) {
  const gift = (id: Present) => w.has(`gift-${friend}-${id}`);
  switch (friend) {
    case 'maren':
      if (gift('token')) return 'Maren shifts her grip on the Dead Man’s Handle to make room for you. “No tossing for the dry end this time. We’ll take turns.”';
      if (gift('scratcher')) return 'Maren closes her hand over the Dead Man’s Handle. “I scratched the last square. We’ll have to build the house ourselves.”';
      break;
    case 'brannoch':
      if (gift('token')) return 'A clink as Brannoch pulls on the Safety Vest. He’s drilled the hole. Your token hangs on a string over his heart.';
      if (gift('coat')) return 'Brannoch pulls a Safety Vest over the coat. There’s a tidy line of new stitches down the sleeve.';
      break;
    case 'grukka':
      if (gift('boots')) return 'Grukka comes back with a coil of Live Wire. “Did you hear me go?” You didn’t. “Good boots.”';
      if (gift('whistle')) return 'Grukka holds up a coil of Live Wire. One short whistle from across the tracks. “There. Someone else knows it too.”';
      break;
    case 'pip':
      if (gift('coat')) return 'Pip finds a book called Sharp Elbows. It slips into the one real pocket of his coat. “Knew that was there for a reason.”';
      if (gift('boots')) return 'Pip finds a book called Sharp Elbows. He tucks a letter into it. “Well, I don’t need it in my boots any more.”';
      break;
    case 'fizzwick':
      if (w.has('chocolate-coin')) return 'Fizzwick catches a Lucky Token on the first bounce. He bites the rim. “Copper. I checked.”';
      if (gift('scratcher')) return 'Fizzwick catches a Lucky Token. “Too late. I used my thumbnail. We’re eating out of the pot.”';
      if (gift('deadman')) return 'Fizzwick catches a Lucky Token one-handed. “Look. Still haven’t let go.”';
      break;
    case 'ilyrene':
      if (gift('token')) return 'Ilyrene holds up a Transfer Slip. On the back she’s recorded the fall of your token. Twenty-six heads. Twenty-four tails. She stopped at fifty.';
      if (gift('vest')) return 'Ilyrene holds up a Transfer Slip. “I’ve got a pocket for this.” She starts taking books out of her vest.';
      break;
  }
  return FOUND[friend];
}
