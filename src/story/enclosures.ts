import type { Mate } from './companions';
import type { End } from './letters';

interface Enclosure {
  earned: string;
  title: string;
  clue: string;
  body: string;
  hint: string;
}

/** An ending can receive more mail on a later trip. The addressee of the
 * enclosure is the passenger responsible for it, even if the letter is older. */
export const ENCLOSURES: Partial<Record<End, Enclosure>> = {
  relieved: {
    earned: 'eleven-off', title: 'Delay slip from Mouse',
    clue: 'I hear there’s a child looking for a driver. Someone who tried to hold the doors before taking the cap. Even one other pair of hands will do.',
    body: 'You were two minutes late because of us. I explained that on the form. My sister says it’s the first time a passenger’s written a late slip for a driver.',
    hint: 'Show this to Denise at Farragut North. The driver can buy you two minutes at the gate.',
  },
};

export const UNDER_SEAT = 'A note under the seat';
export const LAST_WORD: Record<Mate, string> = {
  maren: 'If the fourth buckle sticks, lift it a little first. I know you know. I wanted to tell you something you knew.',
  brannoch: 'I found a place that serves coffee. You’d hate it. I had two cups.',
  grukka: 'Walk in my tracks till you get to the water. After that, make some of your own. I like to see where you’ve been.',
  pip: 'I put the next bit in your pocket. Go on. You looked, didn’t you?',
  fizzwick: 'There once was a heart on a train. No. There once were two. I’m going to need more paper.',
  ilyrene: 'Put a one on a cold window. I’ll put another one beside it. Don’t add them up. They’re standing together.',
};
