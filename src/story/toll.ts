import type { World } from './world';

const PRICE = 50;
export const TOLL_NOTICE = `Reflecting pool toll · ${PRICE} silver per passenger. One ticket covers the whole crew.`;

/** The hero paid on boarding. Denise travels on duty. The people at camp aren't crossing. */
export function tollFare(w: World) {
  const count = w.beside.length;
  const crew = count > 1 && w.has('riders-saved');
  return { crew, fare: PRICE * (crew ? 1 : count) };
}
