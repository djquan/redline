import { MATES, type Mate } from './companions';

/** Facts from the winning timeline, even after the party changes equipment. */
const METHODS = ['healing', 'mail-tube', 'tiffin', 'rescue-lamp', 'quilt', 'house-call'] as const;
export interface Aid {
  healer: Mate;
  patient: Mate;
  method: typeof METHODS[number];
  raised: boolean;
}

export function validAid(a: Aid) {
  return !!a && MATES.includes(a.healer) && MATES.includes(a.patient) && a.healer !== a.patient &&
    METHODS.includes(a.method) && typeof a.raised === 'boolean';
}

/** Remember the first rescue, preferring a return from zero and then a distinctive item. */
export function rememberAid(before: Aid | undefined, next: Aid) {
  const weight = (a: Aid) => (a.raised ? 2 : 0) + Number(a.method !== 'healing');
  return !before || weight(next) > weight(before) ? next : before;
}
