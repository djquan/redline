import { houseAddress } from './blue-house';
import { MATES, type Mate, firstName, namesOf } from './companions';
import { partyGame } from './playground';
import { recipeFor } from './recipes';
import type { Tale } from './world';

const dishes: Record<Mate, string> = {
  maren: 'a loaf with two heels', brannoch: 'a kettle and the good tea', grukka: 'a fish big enough for seconds',
  pip: 'a jar of stolen pickles', fizzwick: 'the orchestra (one)', ilyrene: 'ice for the lemonade',
};

export function invitation(t: Tale) {
  const has = (id: string) => t.flags.includes(id);
  const address = houseAddress(t) ?? 'the Siding';
  const menu = MATES.filter(m => has('supper-' + m)).map(m => firstName(m) + ' brings ' + dishes[m] + '.');
  const dear = MATES.find(m => has('early-' + m));
  const absent = MATES.filter(m => t.bonds[m].standing === 'dead');
  const mine = has('bring-game') ? partyGame(t)?.title : has('bring-recipe') ? recipeFor(t)?.name : has('bring-flame') ? 'One candle' : undefined;
  return [
    'Em’s first birthday. A year from yesterday, by the fire at ' + address + '.',
    ...menu, mine ? mine + ' from you.' : 'Send a word if you can.',
    ...(dear ? ['Come early. ' + firstName(dear) + ' will be waiting.'] : []),
    ...(has('supper-toast') && absent.length ? ['The first toast is to ' + namesOf(absent) + '.'] : []),
    'Em brings cake.',
  ].join(' ');
}
