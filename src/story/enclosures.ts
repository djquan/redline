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
