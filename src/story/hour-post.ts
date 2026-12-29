import { firstName, type Mate } from './companions';

/** The party go on to supper while the hero returns through the glass. */
const notes: Record<Mate, Record<string, string>> = {
  maren: {
    press: 'They’ve sent me a new book of regulations. I’ve kept the last page of the old one. It opens there by itself.',
    sow: 'Somebody’s been following our footprints. Little yellow ones all the way round the wall. I suspect a rabbit.',
  },
  brannoch: {
    cold: 'My aunt could read a fortune in a single tea leaf. I’d give a good deal to know what she’d make of ours.',
    refill: 'I went down to breakfast and found two sugars laid out by my place. I think Em saw us.',
  },
  grukka: {
    count: 'Six. I went back this morning. The little one rides on her mother’s back.',
    sneeze: 'We had thunder last night. All five came up to have a look. I told them you’d be back.',
  },
  pip: {
    keep: 'They won’t take it back without the receipt. I’m counting on you.',
    wind: 'I’ve measured the kitchen. If we start by the stove and go three inches a day we can be under the table by May.',
  },
  fizzwick: {
    rest: 'I’m having trouble with the applause. It’s started doing it whenever I stop playing.',
    play: 'I tried to write it down. What do you call the little note you play with the point of your elbow?',
  },
  ilyrene: {
    kiss: 'It’s half past six. The rain has stopped. I should like to revise my estimate of how much time we have.',
    weather: 'I took an umbrella to bed. The ceiling is perfectly dry. How did you sleep?',
  },
};

export function hourNote(mate: Mate, key: string) {
  if (typeof key !== 'string' || !Object.hasOwn(notes[mate], key)) return;
  return { from: firstName(mate), text: notes[mate][key]! };
}

export function keptHour(mate: Mate, flags: string[]) {
  return Object.keys(notes[mate]).find(key => flags.includes('hour-' + key));
}
