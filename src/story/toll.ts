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
