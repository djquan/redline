import { firstName, type Mate } from './companions';
import type { Aid } from './aid';

export const price: Record<Mate, string> = {
  maren: 'Take my watch tomorrow. Just the first hour. I want to know what it’s like to wake up in daylight.',
  brannoch: 'Sit with me while I mend my shirt. I’ve been putting it off. Gets quiet once the rest of you go to sleep.',
  grukka: 'Tell me if I snore. Everybody says I don’t. Everybody moves their bed.',
  pip: 'Next time somebody asks where I was, you were with me. Don’t ask when. I’ll give you a nudge.',
  fizzwick: 'When I get to the good bit, laugh. You’ll know it. I look at you every time.',
  ilyrene: 'Read to me. Anything. I’d like to get to the bottom of a page without knowing what’s coming.',
};

export const paid: Record<Mate, { deed: (friend: string) => string; reply: string }> = {
  maren: {
    deed: friend => `${friend} took the first hour of Maren’s watch. When she woke, the sun was on her arm.`,
    reply: 'I counted the freckles from here to here. Lost count twice. Nobody came to get me.',
  },
  brannoch: {
    deed: friend => `${friend} sat up with Brannoch while he mended his shirt. They got all the way down one sleeve.`,
    reply: 'I did the other sleeve last week. Took me ten minutes. I reckon I can find us a pair of trousers for tomorrow.',
  },
  grukka: {
    deed: friend => `${friend} gave Grukka an honest account of the snoring. With a demonstration.`,
    reply: 'Both noises? At once? And you moved your bed closer?',
  },
  pip: {
    deed: friend => `Somebody asked where Pip had been. One little nudge and ${friend} could account for every minute.`,
    reply: 'Lovely work. One detail for next time. If we’d spent all morning fishing, at least one of us would smell of bait.',
  },
  fizzwick: {
    deed: friend => `Fizzwick looked up halfway through the joke. ${friend} was already laughing.`,
    reply: 'I had to stop. You do a little whistle when you laugh for real. I’ve been trying to get that whistle for weeks.',
  },
  ilyrene: {
    deed: friend => `${friend} read Ilyrene a page from a book someone left on the train. It began halfway through a wedding.`,
    reply: 'Slow down. She’s still got the ring on her tongue. How’s she going to say “I do”?',
  },
};

export function watchEntry(speaker: Mate, friend: Mate) {
  return `${firstName(speaker)} writes both names in the watch book. The last stroke of ${firstName(friend)}’s name loops back round the pair of them.`;
}

export function knotEntry({ patient, healer }: Aid, has: (flag: string) => boolean) {
  if (has('knot-paid')) {
    if (has('pool-watch') && !has('knot-price')) {
      return has('withdrew-' + patient) ? watchEntry(patient, healer) : watchEntry(healer, patient);
    }
    return paid[patient].deed(firstName(healer));
  }
  return has('knot-price') ? firstName(patient) + ' asked, “' + price[patient] + '”' : '';
}
