import { BOONS, FINDS } from '../rules/boons';
import { SeededRng } from '../rules/core';
import { setOf } from '../rules/sets';
import { type Rider, type Run, STATIONS, give, rider } from './run';

export interface Loan { item: string; to: number }
export const LOCKER_NAMES = 2;

export function matchingSet(id: string, r: Rider) {
  const set = setOf(id);
  if (!set || r.boons.includes(id)) return;
  return set.pieces.filter(piece => r.boons.includes(piece)).length === 1 ? set : undefined;
}

/** A crew member sets a piece aside for a specific rider. Prefer a new pair, then a second rider. */
export function lockerOptions(run: Run): Loan[] {
  if (run.locker || run.cleared !== STATIONS.length - 1 || run.at !== null || run.aboard || run.found ||
      (run.signatures?.length ?? 0) < LOCKER_NAMES) return [];
  const rng = new SeededRng(run.seed ^ 0x10c4);
  const taken = new Set(run.riders.flatMap(r => r.boons));
  if (run.claim) taken.add(run.claim.item);
  const stock = run.riders.flatMap((r, to) => {
    const c = rider(r);
    return FINDS.filter(id => !taken.has(id) && BOONS[id]!.fits(c))
      .map(item => ({ item, to, pair: !!matchingSet(item, r) }));
  });
  const result: Loan[] = [];
  while (result.length < 2) {
    const left = stock.filter(o => !result.some(p => p.item === o.item));
    if (!left.length) break;
    const others = left.filter(o => o.to !== result[0]?.to);
    const pool = others.length ? others : left;
    const pairs = pool.filter(o => o.pair);
    const choices = pairs.length && (others.length || !result.length) ? pairs : pool;
    const { item, to } = choices[Math.floor(rng.next() * choices.length)]!;
    result.push({ item, to });
  }
  return result;
}

export function takeFromLocker(run: Run, { item, to }: Loan) {
  if (!lockerOptions(run).some(o => o.to === to && o.item === item)) return false;
  run.found = item;
  give(run, to);
  run.locker = { item, to };
  return true;
}
