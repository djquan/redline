import { MATES, type Mate } from './companions';
import { ENCLOSURES, UNDER_SEAT } from './enclosures';
import { ENDINGS } from './finale';
import type { ReturnCard } from './return-post';
import type { Tale } from './world';

export type End = keyof typeof ENDINGS;
export const isEnding = (key: unknown): key is End => typeof key === 'string' && Object.hasOwn(ENDINGS, key);
export interface Farewell { from: Mate; to: string }
export interface CarriedLetter { id: End; to: string; enclosure?: string; farewell?: Farewell }
export const CHANNELS = ['line', 'air'] as const;
export type Channel = typeof CHANNELS[number];
export interface Post {
  returns: ReturnCard[];
  endings: string[];
  post: Partial<Record<End, string>>;
  farewell?: Farewell | null;
  enclosures?: Partial<Record<End, string>>;
  replies: Partial<Record<End, Partial<Record<Channel, string>>>>;
}

/** The passenger on this trip may be different from the name on the envelope. */
export interface Delivery {
  id: End;
  passenger: string;
  to: string;
  first: boolean;
  enclosure?: string;
  /** Only a newly signed slip. It belongs to the letter brought from an earlier trip. */
  reply?: { id: End; channel: Channel };
}

export function markEnding(book: Post, tale: Tale): Delivery | undefined {
  const id = tale.ending;
  if (!isEnding(id)) return;
  const { letter, you } = tale;
  let reply: Delivery['reply'];
  if (letter && book.endings.includes(letter.id)) {
    const channel = CHANNELS.find(c => tale.flags.includes('radio-' + c));
    if (channel && !book.replies[letter.id]?.[channel]) {
      (book.replies[letter.id] ??= {})[channel] = you.name;
      reply = { id: letter.id, channel };
    }
  }
  const first = !book.endings.includes(id);
  if (first) {
    book.endings.push(id);
    book.post[id] = you.name;
  }
  const slip = ENCLOSURES[id];
  const delivery: Delivery = { id, passenger: you.name, to: book.post[id] ?? 'the passenger', first, reply };
  if (id === 'exchange' && !book.farewell) {
    const from = MATES.find(m => tale.flags.includes('exchanged-' + m));
    if (from) {
      book.farewell = { from, to: you.name };
      delivery.enclosure = UNDER_SEAT;
    }
  }
  if (slip && tale.flags.includes(slip.earned) && !book.enclosures?.[id]) {
    (book.enclosures ??= {})[id] = you.name;
    delivery.enclosure = slip.title;
  }
  return delivery;
}

interface Letter { from: string; clue: string; body: string[] }

export const LETTERS: Record<End, Letter> = {
  nonstop: {
    from: 'Laundry room, car 6',
    clue: 'Count the empty seats. The train goes all the way through when you take the very last one.',
    body: [
      'There was a bit of a to-do at the far end over who ought to get out first. People were quite sweet about it. A man said he’d only been on since Tuesday and he was in no hurry.',
      'We had to ask him which Tuesday.',
      'I’ve got eighteen coats here. The others had a good long while to sew their names inside. If you’ve a list of the last lot I’d be grateful for a copy.',
    ],
  },
  exchange: {
    from: 'The person across the aisle',
    clue: 'Fall in love. Bring them along when only your own seat is left. You can give it away.',
    body: [
      'I promised to write when we got there. I was given your name and the name of an inn and told to put the rest in the hands of a competent pigeon.',
      'There’s a bit I’ve been trying to put nicely and I can’t. I asked if there was a message for you. The answer was yes. Then no. Then it was the end of the line.',
      'I’m sorry. I thought you’d want all three.',
    ],
  },
  relieved: {
    from: 'Your predecessor',
    clue: 'Ask who’s going to drive the train tomorrow. You could do the job yourself.',
    body: [
      'There’s a loose catch on the side window. Two folded tickets will do it. One will do it till you get up to speed.',
      'If anybody asks how far it is, give it to them in minutes. They’ve walked far enough.',
      'I got home at ten past nine. There was still time to put the bins out. I stood in the road with my hand on the lid, thinking of you.',
    ],
  },
  open: {
    from: 'Claims, passenger property',
    clue: 'You need four people to help hold the door. Earn trust at camp, help Denise and go back for the passengers. Leave seats empty.',
    body: [
      'We have received your report of one glove, left hand, lost in the doors.',
      'We have to date received 1,416 gloves, left hand, lost in the doors. Please supply a description.',
      'A little girl called Dot has brought us a crayon drawing of the back of your hand. She thinks she could probably draw the palm as well if that would be any help.',
    ],
  },
  terminus: {
    from: 'An address in two alphabets',
    clue: 'Listen to Fizzwick at the campfires. Keep him with you and ask for the rest of the tune before the train fills up.',
    body: [
      'I came out in a field of barley holding a paper bag with a sandwich in it. The fellow who owned the field asked what I was and I said dental hygienist. He said they could use one.',
      'Tell the little man who got us off the train I’m doing fine. I’ve got a chair that goes back and everything.',
      'Would you know where I might send for a box of gloves?',
    ],
  },
  dean: {
    from: 'O. Vell, visiting faculty',
    clue: 'Keep Osric Vell alive. Go back to him at the Siding and hear out his offer. A full train won’t wait.',
    body: [
      'I have a class of forty-one thousand, diminished this morning by one.',
      'Sela of Low Fell. It took her three evenings to teach me those two vowels. I had meant to give her a little green walking guide for the journey. She was home before I could find it.',
      'I have put the book back on the shelf. I look forward to a very full shelf.',
    ],
  },
  seated: {
    from: 'The man with the paper cup',
    clue: 'You can always sit down. Try it while there’s still room beside you.',
    body: [
      'Your ten minutes are up. They were up on Monday, in fact, but you looked so comfortable I went round again. My tea is still hot. The biscuit has been going soft now for a week.',
      'Come down to the next car on Thursday. We’re starting a newspaper. We need somebody who’s been outside recently to do the weather.',
      'You can make it up. We’d just like to know what to wear.',
    ],
  },
  dark: {
    from: 'Maintenance, night crew',
    clue: 'While there are still empty seats, look at the lever. You can stop the train for good.',
    body: [
      'We found the lever. I’ve put it in the tool cage. I don’t suppose you’ll be wanting it back.',
      'I went down again on my own with a torch. There’s writing on the inside of the glass. Looks like somebody’s doing a crossword. They were stuck on a nine-letter word for a thing you leave burning in a window.',
      'I wrote NIGHTLIGHT on the outside, which is ten. Somebody drew another square. This morning when I came on shift there was a clue for me.',
    ],
  },
  forward: {
    from: 'Room 7, Eckington',
    clue: 'Get Arthur through to Carol at the Night Window. Bring Rita’s whole shift home at Eckington Yard. With four helpers and seats to spare, ask Rita about the last car.',
    body: [
      'Dear Person,',
      'Daddy came to school. He had a piece of paper with a lot of names on it. He said somebody very nice had got him there and did I know who it was.',
      'I did the trick with the side of the pencil on the paper. I got your name and all the rest of them.',
      'I’ve done it on the envelope too. Don’t rub it or you’ll come off again.\nLove, Nell',
    ],
  },
};
