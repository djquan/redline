import { SeededRng } from '../rules/core';

/** One signature at each of the four middle stations. The order follows the calendar on a daily ride. */
export const STAFF = [
  { name: 'Lou, the night cleaner', memory: 'Lou still finding sunflower seeds in the cab?', line: 'Lou signs with a marker from her apron. “I’m still finding sunflower seeds in that cab. Just so he knows.”' },
  { name: 'Sol, the shoeshine man', memory: 'Two cats. Sol draws them on my receipt every Friday.', line: 'Sol gets a thumbprint on the card. He makes a second one beside it and draws in two sets of ears.' },
  { name: 'Ruth at the newspaper stand', memory: 'Ruth wrote down the score for me? Don’t tell me. I’ve got the ninth on tape.', line: 'Ruth writes, “The Orioles won.” She says he always had to leave before the ninth.' },
  { name: 'The Brookland choir', memory: 'Is that the Brookland choir? All those voices only count for one, I’m afraid.', line: 'The choir passes the pen down the row. The last soprano writes her name very small, just over the fold.' },
];
export type Signer = (typeof STAFF)[number];
export const REQUIRED = 3;

// Exactly two finds and two quieter stops. The separate draw leaves opponents and prizes alone.
const ORDERS = ['0011', '0101', '0110', '1001', '1010', '1100'];
export function signerAt(seed: number, cleared: number, side: number) {
  const order = ORDERS[Math.floor(new SeededRng(seed ^ 0x847).next() * ORDERS.length)]!;
  return order[cleared - 1] === String(side) ? STAFF[cleared - 1] : undefined;
}

export const validSignatures = (s: unknown, cleared: number) => s === undefined || (Array.isArray(s) &&
  s.every((n, i) => Number.isInteger(n) && n >= 1 && n <= STAFF.length && n < cleared && (!i || n > s[i - 1])));
