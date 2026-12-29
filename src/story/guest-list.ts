import { windowSign } from './window-sign';
import { houseAddress } from './blue-house';
import { MATES, type Mate, firstName, namesOf } from './companions';
import { partyGame } from './playground';
import { recipeFor } from './recipes';
import type { Tale } from './world';

export const fillings = {
  butter: { text: 'Butter it while it’s hot.', reply: 'Butter right to the edges. I licked the paper.' },
  jam: { text: 'Spoon in the cherry jam.', reply: 'I kept the cherry stones. Do you think they’d grow on this side?' },
  salt: { text: 'A pinch of the good salt.', reply: 'It was the coarse salt that did it. I was thirsty. I went looking for a tap. That’s how I found the door.' },
  both: { text: 'Cut it in half. One sweet, one salt.', reply: 'Two halves, one sweet and one salt. I put them back together to see what would happen. I’d do it again.' },
};
const flavors = Object.keys(fillings) as (keyof typeof fillings)[];
export const breadOrder = (t: Tale) => flavors.find(id => t.flags.includes('bun-' + id));

export function breadNote(t: Tale) {
  const bun = breadOrder(t);
  if (!bun) return;
  const text = t.flags.includes('bess-invited') ? 'Em ate the reflection of your roll. Bess has an order for next year’s party.'
    : t.flags.includes('birthday-list')
      ? 'A grease spot shaped like a hand. You ate the roll on one side of the glass. Somebody else ate it on the other.'
      : 'A greasy paper bag from Bell Street. Bring it to the trunk next time you’re at the Siding.';
  return { icon: 'bakery', name: 'The thirteenth roll', text };
}

const dishes: Record<Mate, string> = {
  maren: 'a loaf with two heels', brannoch: 'a kettle and the good tea', grukka: 'a fish big enough for seconds',
  pip: 'a jar of stolen pickles', fizzwick: 'the orchestra (one)', ilyrene: 'ice for the lemonade',
};

export function supperPair(t: Tale) {
  return t.aid && t.flags.includes('knot-supper') ? [firstName(t.aid.healer), firstName(t.aid.patient)] as const : undefined;
}

export function supperList(t: Tale) {
  const has = (id: string) => t.flags.includes(id);
  const guests = MATES.filter(m => has('supper-' + m)).map(m => firstName(m));
  if (has('bess-invited')) guests.push('Bess');
  const offer = has('bring-game') ? partyGame(t)?.title : has('bring-recipe') ? recipeFor(t)?.name : has('bring-flame') ? 'One candle' : undefined;
  return { guests, offer };
}
export type SupperList = ReturnType<typeof supperList>;

export function invitation(t: Tale) {
  const has = (id: string) => t.flags.includes(id);
  const address = houseAddress(t) ?? 'the Siding';
  const menu = MATES.filter(m => has('supper-' + m)).map(m => firstName(m) + ' brings ' + dishes[m] + '.');
  const dear = MATES.find(m => has('early-' + m));
  const absent = MATES.filter(m => t.bonds[m].standing === 'dead');
  const picture = windowSign(t);
  const pair = supperPair(t);
  const { offer: mine } = supperList(t);
  return [
    'Em’s first birthday. A year from yesterday, by the fire at ' + address + '.',
    ...(has('bess-invited') ? ['Bess brings thirteen rolls on each side of the glass.'] : []),
    ...menu, mine ? mine + ' from you.' : 'Send a word if you can.',
    ...(dear ? ['Come early. ' + firstName(dear) + ' will be waiting.'] : []),
    ...(has('supper-toast') && absent.length ? ['The first toast is to ' + namesOf(absent) + '.'] : []),
    ...(pair ? ['Two chairs stitched together in red for ' + pair.join(' and ') + '.'] : []),
    'Em brings cake.',
    ...(picture ? ['Your private sign with Em is ' + picture.name + '.'] : []),
    ...(has('em-signed') ? ['A charcoal print on the back. Em’s name reads backwards again.'] : []),
  ].join(' ');
}
