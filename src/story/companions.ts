import type { Build } from '../rules/character';
import { PREMADES } from '../rules/premades';

export const MATES = ['maren', 'brannoch', 'grukka', 'pip', 'fizzwick', 'ilyrene'] as const;
export type Mate = (typeof MATES)[number];

export const isMate = (id: string): id is Mate => MATES.some(m => m === id);
export const buildOf = (m: Mate): Build => PREMADES.find((b) => b.id === m)!;
export const firstName = (m: Mate) => buildOf(m).name.split(' ')[0]!;
const list = new Intl.ListFormat('en');
export const namesOf = (mates: readonly Mate[]) => list.format(mates.map(firstName));
