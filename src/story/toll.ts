import type { Choice } from './director';
import { firstName, type Mate } from './companions';
import type { World } from './world';

const PRICE = 50;
export const TOLL_NOTICE = `Pool toll · ${PRICE} silver per passenger. One ticket covers the whole crew.`;

/** The hero paid on boarding. Denise travels on duty. The people at camp aren't crossing. */
export function tollFare(w: World) {
  const count = w.beside.length;
  const crew = count > 1 && (w.has('riders-saved') || !!rescueCrew(w));
  return { crew, fare: PRICE * (crew ? 1 : count) };
}

/** Denise can put a working pair on the roster. Her own passengers come first. */
export function rescueCrew(w: World) {
  const tied = w.tale.aid;
  if (tied && !w.has('riders-saved') && w.has('knot-held') && w.guardedBy(tied.healer)) return tied;
}

/** The objector gives you one last chance to take the order back. */
export function lastChance(w: World, named: Mate) {
  const { fare } = tollFare(w), name = firstName(named);
  const choices: Choice[] = [];
  if (w.has('ferry-pass')) choices.push({ id: 'cross', text: 'Show the night ferry pass.', why: 'Everybody crosses free' });
  if (w.tale.silver >= fare) choices.push({ id: 'spend', text: `Pay ${fare} silver instead.`, why: `Everybody crosses · ${w.tale.silver - fare} silver left` });
  choices.push(
    { id: 'defend', text: `Stand with ${name}. Fight the Tollkeeper.` },
    { id: 'give', text: 'Let the door close.', why: `${name} dies · The rest cross free`, tone: 'blood' },
  );
  return choices;
}
